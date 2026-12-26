import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import { Category, Promotion, Store } from "../../src/models/index.js";
import { startTestDb } from "../helpers/db.js";

const app = createApp();
let stop: () => Promise<void>;

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
  await seedDemo();
});
afterAll(() => stop());

const get = (query: string, lang = "uz") => request(app).get(`/${lang}/for-you${query}`);
async function section(query: string, lang = "uz") {
  const response = await get(query, lang);
  expect(response.status, query).toBe(200);
  return response.text.replaceAll("&#x3D;", "=").replaceAll("&amp;", "&").replaceAll("&#x27;", "'");
}
const cards = (html: string) => [...html.split("</ul>")[0]!.matchAll(/card-link" href="\/(?:uz|ru)\/stores\/([a-z0-9-]+)"/g)].map((match) => match[1]!);
const way = (html: string) => html.match(/\/journey\?stores=([a-z0-9,-]+)&from=[12]&suggested=1"/)?.[1]?.split(",");

describe("the section", () => {
  it("shows four stores of the chosen categories and one way through the same four", async () => {
    const html = await section("?aim=shopping&categories=cosmetics,sweets");
    const slugs = cards(html);
    expect(slugs).toHaveLength(4);
    const own = await Category.find({ slug: { $in: ["cosmetics", "sweets"] } }).lean();
    expect(await Store.countDocuments({ slug: { $in: slugs }, categoryId: { $in: own.map(({ _id }) => _id) } })).toBe(4);
    expect([...way(html)!].sort()).toEqual([...slugs].sort());
    // Only the inside: the home page has its own head and styles.
    expect(html).not.toMatch(/<html|<style|<script/);
  });

  it("the way opens Shopping Journey with the same first store", async () => {
    const html = await section("?aim=shopping&categories=men,shoes");
    const address = html.match(/href="(\/uz\/journey[^"]+)"/)![1]!;
    const journey = await request(app).get(address);
    expect(journey.status).toBe(200);
    expect(journey.text.split("<ol>")[1]).toMatch(new RegExp(`^[^]*?/stores/${way(html)![0]}"`));
  });

  it("both languages recommend the same stores", async () => {
    const query = "?aim=explore&categories=kids";
    expect(cards(await section(query, "ru"))).toEqual(cards(await section(query)));
    expect(await section(query, "ru")).toContain("Открыть маршрут");
  });

  it("a hidden store, a hidden category and an ended promotion are not shown", async () => {
    const query = "?aim=discounts&categories=sweets";
    const before = cards(await section(query));
    await Store.updateOne({ slug: before[0] }, { isActive: false });
    expect(cards(await section(query))).not.toContain(before[0]);
    await Store.updateOne({ slug: before[0] }, { isActive: true });

    await Category.updateOne({ slug: "sweets" }, { isActive: false });
    expect(cards(await section("?aim=shopping&categories=sweets,men")).some((slug) => before.includes(slug))).toBe(false);
    await Category.updateOne({ slug: "sweets" }, { isActive: true });

    const starbucks = (await Store.findOne({ slug: "starbucks" }).lean())!;
    const promotion = (await Promotion.findOne({ storeId: starbucks._id }).lean())!;
    expect(await section(query)).toContain(promotion.title!.uz);
    await Promotion.updateOne({ _id: promotion._id }, { endsAt: new Date(Date.now() - 1000), startsAt: new Date(Date.now() - 5000) });
    expect(await section(query)).not.toContain(promotion.title!.uz);
  });

  it("wrong answers do not break it, and nothing of them comes back in the page", async () => {
    for (const query of ["", "?aim=x&categories=nothing", "?aim=shopping&aim=gifts&categories[$ne]=1", "?categories=<script>alert(1)</script>"]) {
      const html = await section(query);
      expect(cards(html)).toHaveLength(4);
      expect(html).not.toContain("alert(1)");
    }
  });

  it("is kept for everybody with the same answers, for a minute, and not by search engines", async () => {
    const { headers } = await get("?aim=gifts&categories=kids");
    expect(headers["vercel-cdn-cache-control"]).toBe("max-age=60");
    expect(headers["set-cookie"]).toBeUndefined();
    expect(headers["x-robots-tag"]).toBe("noindex");
  });
});

describe("the home page", () => {
  it("asks about the categories that have stores, and is the same page for everybody", async () => {
    const own = (await Category.findOne({ slug: "kids" }).lean())!;
    await Store.updateMany({ categoryId: own._id }, { isActive: false });
    const { text, headers } = await request(app).get("/uz").set("Cookie", "interests=kids");
    await Store.updateMany({ categoryId: own._id }, { isActive: true });
    const questions = text.slice(text.indexOf('id="questions"'), text.indexOf('id="interests"'));
    expect([...questions.matchAll(/name="category" value="([a-z]+)"/g)].map((match) => match[1])).toEqual(["men", "women", "shoes", "cosmetics", "sweets"]);
    expect(questions.match(/data-aim=/g)).toHaveLength(4);
    expect(text).toMatch(/id="for-you"[^>]* hidden>/);
    expect(headers["vary"] ?? "").not.toMatch(/cookie/i);
  });

  it("without counting it says nothing about statistics", async () => {
    const { text } = await request(app).get("/uz");
    expect(text).not.toContain("Statistikaga ism");
    expect(text).not.toContain("count-me\"");
  });
});
