import mongoose from "mongoose";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import { Category } from "../../src/models/index.js";
import { startTestDb } from "../helpers/db.js";

let app: ReturnType<typeof createApp>;
let stop: () => Promise<void>;
// Every test is another visitor, so the counters do not mix.
let ip = "";
let visitor = 0;

beforeAll(async () => {
  process.env.VERCEL = "1";
  app = createApp();
  stop = await startTestDb();
  await connectDb();
  await seedDemo();
});
afterAll(async () => {
  delete process.env.VERCEL;
  await stop();
});
beforeEach(() => {
  ip = `203.0.113.${++visitor}`;
});
afterEach(() => vi.restoreAllMocks());

const get = (path: string, from = ip) => request(app).get(path).set("X-Forwarded-For", from);
const api = async (query: string) => (await get(`/api/search?${query}`)).body.stores as { url: string }[];

async function sendMany(times: number, path: string) {
  const answers = await Promise.all(Array.from({ length: times }, () => get(path)));
  return answers.map((answer) => answer.status);
}

describe("/api/search", () => {
  it.each(["q=chanel", "q=шарф&lang=ru", "q=kiyim&floor=2", "category=shoes", "", "floor=abc&q=chanel&q=sharf", "category[$ne]=men", "q=.*"])(
    "gives the same stores in the same order as the catalogue: %s",
    async (query) => {
      const lang = query.includes("lang=ru") ? "ru" : "uz";
      const html = (await get(`/${lang}/stores?${query}`)).text;
      const onPage = [...html.matchAll(/class="card-link" href="(\/\w\w\/stores\/[^"]+)"/g)].map((match) => match[1]);
      expect((await api(query)).map((store) => store.url)).toEqual(onPage);
    },
  );

  it("knows nothing of guesses while Smart Search is off", async () => {
    const { body } = await get("/api/search?q=krasovka");
    expect(body).toEqual({ stores: [] });
    const { text } = await get("/uz/stores?q=krasovka");
    expect(text).not.toContain("data-guess");
    expect(text).toContain("Mos do&#x27;kon topilmadi");
  });

  it("returns public fields only", async () => {
    expect(await api("q=gucci&lang=ru")).toEqual([
      {
        url: "/ru/stores/gucci",
        mapUrl: "/ru/map?store=gucci",
        name: "Gucci",
        category: "Женская одежда",
        floor: "1 этаж",
        imageUrl: "/img/stores/gucci.webp?v=dev",
        promotion: "Скидка 20% на шарфы",
        discount: "−20%",
      },
    ]);
  });

  it("answers unknown addresses with JSON", async () => {
    const response = await get("/api/none");
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 404 });
  });
});

describe("rate limit", () => {
  it("refuses request 61 of one address, also when they arrive together", async () => {
    const statuses = await sendMany(60, "/api/search?q=chanel");
    expect(new Set(statuses)).toEqual(new Set([200]));

    const refused = await get("/api/search?q=chanel");
    expect(refused.status).toBe(429);
    expect(refused.body).toEqual({ error: 429 });
    expect(Number(refused.headers["retry-after"])).toBeGreaterThan(0);
    expect(Number(refused.headers["retry-after"])).toBeLessThanOrEqual(60);

    // The catalogue search shares the counter and answers with a page in its language.
    const page = await get("/ru/stores?q=chanel");
    expect(page.status).toBe(429);
    expect(page.headers["retry-after"]).toBeDefined();
    expect(page.text).toContain("Слишком много запросов");

    // Ordinary browsing and other visitors are not affected.
    expect((await get("/uz/stores?floor=1")).status).toBe(200);
    expect((await get("/api/search?q=chanel", "198.51.100.1")).status).toBe(200);
  });

  it("cannot be avoided with a forged forwarded address", async () => {
    // Vercel appends the real address; everything before it is typed by the visitor.
    await Promise.all(Array.from({ length: 60 }, (_, i) => get("/api/search?q=a", `10.0.0.${i}, ${ip}`)));
    expect((await get("/api/search?q=a", `10.9.9.9, ${ip}`)).status).toBe(429);
  });

  it("allows 300 visits a minute on pages without a search, but never limits the bot", async () => {
    const statuses = await sendMany(300, "/uz/nothing");
    expect(new Set(statuses)).toEqual(new Set([404]));
    expect((await get("/uz/stores?category=women")).status).toBe(429);
    expect((await get("/health")).status).toBe(429);
    expect((await request(app).post("/bot/webhook").set("X-Forwarded-For", ip)).status).not.toBe(429);
  });

  it("answers 503 at once when the database is gone", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const gone = Object.assign(new Error("secret-host:27017"), { name: "MongoServerSelectionError" });
    vi.spyOn(mongoose.connection.collection("rateLimits"), "findOneAndUpdate").mockRejectedValue(gone);
    const response = await get("/api/search?q=chanel");
    expect(response.status).toBe(503);
    expect(response.text).not.toContain("secret-host");
  });

  it("stores no address and lets MongoDB delete the counters", async () => {
    await get("/api/search?q=chanel");
    const collection = mongoose.connection.collection("rateLimits");
    expect(JSON.stringify(await collection.find().toArray())).not.toContain("203.0.113");
    expect(await collection.indexes()).toContainEqual(expect.objectContaining({ key: { expire: -1 }, expireAfterSeconds: 0 }));
  });

  it("keeps counting in memory when the shared counter fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(mongoose.connection.collection("rateLimits"), "findOneAndUpdate").mockRejectedValue(new Error("store down"));
    expect(new Set(await sendMany(60, "/api/search?q=chanel"))).toEqual(new Set([200]));
    expect((await get("/api/search?q=chanel")).status).toBe(429);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("Rate limit store failed"), "Error");
  });
});

describe("Smart Search on the catalogue page", () => {
  beforeEach(() => {
    process.env.SMART_SEARCH = "on";
  });
  afterEach(() => {
    delete process.env.SMART_SEARCH;
  });
  // Between the beginning of the box and the cards of the results.
  const box = (html: string) => /<div data-guess[\s\S]*?<ul class="cards"/.exec(html)![0];
  const isHidden = (html: string) => /^<div data-guess[^>]* hidden/.test(box(html));
  const emptyIsHidden = (html: string) => /data-empty hidden/.test(html);

  it("shows the stores of the corrected word and says which word it is", async () => {
    const { text } = await get("/uz/stores?q=krasovka");
    expect(box(text)).toContain('<a href="/uz/stores?q&#x3D;krossovka" data-word>krossovka</a><span data-after> demoqchidirsiz?</span>');
    expect(text).toContain('href="/uz/stores/adidas"');
    expect(text).toContain('href="/uz/stores/nike"');
    expect(isHidden(text)).toBe(false);
    expect(emptyIsHidden(text)).toBe(true);
    const { body } = await get("/api/search?q=красовка&lang=ru");
    expect(body.guess).toMatchObject({ before: "Возможно, вы имели в виду ", text: "кроссовки", after: "?", maybe: [] });
    expect(body.stores).toHaveLength(2);
  });

  it("only asks when it is not sure", async () => {
    const { body } = await get("/api/search?q=nkie");
    expect(body.stores).toEqual([]);
    expect(body.guess).toMatchObject({ text: "Nike", url: "/uz/stores?q=Nike" });
    expect(body.guess.maybe.map((store: { url: string }) => store.url)).toEqual(["/uz/stores/nike"]);
    const { text } = await get("/uz/stores?q=nkie");
    expect(box(text)).toContain('class="hit" href="/uz/stores/nike"');
    expect(emptyIsHidden(text)).toBe(true);
  });

  it("offers the categories when nothing fits, and stays quiet when everything does", async () => {
    const nothing = (await get("/uz/stores?q=noutbuk")).text;
    expect(isHidden(nothing)).toBe(true);
    expect(emptyIsHidden(nothing)).toBe(false);
    expect(nothing).toContain('<a class="option" href="/uz/stores?category=shoes">');
    const right = (await get("/uz/stores?q=krossovka")).text;
    expect(isHidden(right)).toBe(true);
    expect(emptyIsHidden(right)).toBe(true);
    expect((await get("/api/search?q=krossovka")).body.guess).toBeUndefined();
  });

  it("blames the filter, not the mall, when a filter is chosen", async () => {
    const { text } = await get("/uz/stores?q=gucci&category=shoes");
    expect(text).toContain("<p data-narrowed>");
    expect(text).toContain("<div data-unknown hidden>");
    expect((await get("/uz/stores?q=noutbuk")).text).toContain("<p data-narrowed hidden>");
  });

  it("the list of the home page has its own counter and does not use up the searches", async () => {
    const { body } = await get("/api/suggest?q=krasovka");
    expect(body.guess.text).toBe("krossovka");
    expect(body.category.url).toBe("/uz/stores?category=shoes");
    expect(body.meaning).toBeUndefined();
    expect(new Set(await sendMany(60, "/api/suggest?q=nike"))).toEqual(new Set([200]));
    expect((await get("/api/search?q=nike")).status).toBe(200);
    expect(new Set(await sendMany(240, "/api/suggest"))).toContain(429);
  });

  it("does not offer a hidden category, and is closed while Smart Search is off", async () => {
    await Category.updateOne({ slug: "shoes" }, { isActive: false });
    const { body } = await get("/api/suggest?q=krasovka");
    await Category.updateOne({ slug: "shoes" }, { isActive: true });
    expect(body.stores).toHaveLength(2);
    expect(body.category).toBeUndefined();
    delete process.env.SMART_SEARCH;
    expect((await get("/api/suggest?q=nike")).status).toBe(404);
  });

  it("a hostile text comes back only escaped", async () => {
    const { text } = await get(`/uz/stores?q=${encodeURIComponent('"><img src=x> krossovka')}`);
    expect(text).not.toContain("<img src=x>");
  });
});
