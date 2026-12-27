import type { Express } from "express";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import { newCode } from "../../src/lib/couponCode.js";
import { addDays, startOfDay, tashkentDay } from "../../src/lib/tashkentTime.js";
import { Coupon, CouponCampaign, Promotion, StatDay, Store } from "../../src/models/index.js";
import { undoCoupon } from "../../src/services/couponService.js";
import { loggedIn, prepareAdmin } from "../helpers/admin.js";
import { DAY, newCampaign, switchCoupons } from "../helpers/coupons.js";
import { startTestDb } from "../helpers/db.js";

let stop: () => Promise<void>;
let app: Express;
let admin: Awaited<ReturnType<typeof loggedIn>>;

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
  await seedDemo();
  await prepareAdmin();
  process.env.STATS = "on";
  switchCoupons();
  app = createApp();
  admin = await loggedIn(app);
});
afterAll(async () => {
  delete process.env.STATS;
  switchCoupons("off");
  await stop();
});
beforeEach(async () => {
  await Promise.all([StatDay.deleteMany(), Coupon.deleteMany(), CouponCampaign.deleteMany(), Promotion.deleteMany({ "title.uz": /^Sinov/ })]);
});

const today = tashkentDay(new Date());
const noon = (ago: number) => new Date(startOfDay(addDays(today, -ago)).getTime() + DAY / 2);
type Campaign = Awaited<ReturnType<typeof newCampaign>>;

// "count" coupons that were given "ago" days before today.
async function give({ campaign, storeId }: Campaign, count: number, { ago = 2, status = "active", ...more }: { ago?: number; status?: string; [field: string]: unknown } = {}) {
  const usedStore = more.usedIn ?? storeId;
  delete more.usedIn;
  const used = { at: noon(1), storeId: usedStore, cashierId: new mongoose.Types.ObjectId(), op: "op" };
  await Coupon.insertMany(Array.from({ length: count }, () => ({
    code: newCode(), key: "k", campaignId: campaign._id, storeId, channel: "bot", lang: "uz", counted: true, status, issuedAt: noon(ago),
    expiresAt: new Date(Date.now() + 5 * DAY), purgeAt: new Date(Date.now() + 400 * DAY), ...(status === "used" && { used }), ...more,
  })));
}
const look = (id: string, seen: number, opened: number, channel: "site" | "miniapp" | "bot" = "site") =>
  StatDay.create({ _id: `${addDays(today, -1)}|${channel}|uz|phone`, day: addDays(today, -1), channel, lang: "uz", device: "phone", expiresAt: new Date(Date.now() + DAY), n: { visits: 1 }, promotions: { [id]: { seen, opened } } });

const page = async (query = "") => {
  const answer = await admin.get(`/admin/analytics/promotions${query}`);
  expect(answer.status).toBe(200);
  expect(answer.text).not.toMatch(/NaN|undefined|style=/);
  return answer.text.replace(/&#x27;/g, "'");
};
const figures = (html: string) => Object.fromEntries([...html.matchAll(/figure-name">([^<]+)<\/span>\s*<strong>([^<]+)/g)].map(([, name, number]) => [name, number]));
// [count, share] of each step.
const funnel = (html: string) => [...html.matchAll(/<small>necha (?:marta|dona)<\/small><\/th><td>.*?<\/svg> ([^<]+)<\/td><td>([^<]+)</g)].map(([, count, share]) => [count, share]);
const rows = (html: string) => [...html.matchAll(/<td class="name"><a[^>]*>([^<]+)/g)].map(([, name]) => name);

it("is closed without a login", async () => {
  expect((await request(app).get("/admin/analytics/promotions")).status).toBe(302);
});

it("1 200 given and 340 used is 28,3%, and the parts make the whole", async () => {
  const campaign = await newCampaign({ limit: 2000 });
  await give(campaign, 340, { status: "used" });
  await give(campaign, 610);
  await give(campaign, 230, { expiresAt: new Date(Date.now() - 1000) });
  await give(campaign, 20, { status: "cancelled" });
  const html = await page();
  expect(figures(html)).toMatchObject({ Ishlatilgan: "340", "Foydalanish darajasi": "28,3%", Faol: "610", "Muddati tugagan": "230", "Bekor qilingan": "20" });
  expect(figures(html).Berilgan!.replace(/\s/g, "")).toBe("1200");
});

it("the way from a view to the till leaves out who refused the statistics, the figures do not", async () => {
  const campaign = await newCampaign();
  await look(campaign.id, 200, 50);
  await give(campaign, 8);
  await give(campaign, 2, { status: "used" });
  await give(campaign, 5, { status: "used", counted: false });
  const html = await page();
  expect(funnel(html)).toEqual([["200", "–"], ["50", "25%"], ["10", "20%"], ["2", "20%"]]);
  expect(figures(html)).toMatchObject({ Berilgan: "15", Ishlatilgan: "7" });
  expect(html).toContain("5 ta kuponi bu yerga kirmagan");
});

it("shows no share over 100%, and none between the steps of one channel", async () => {
  const campaign = await newCampaign();
  await look(campaign.id, 3, 2);
  await give(campaign, 4);
  expect(funnel(await page())).toEqual([["3", "–"], ["2", "66,7%"], ["4", "–"], ["0", "0%"]]);
  // Pressed on the site, given in the bot.
  expect(funnel(await page("?channel=bot"))).toEqual([["0", "–"], ["0", "–"], ["4", "–"], ["0", "0%"]]);
  expect(figures(await page("?channel=site")).Berilgan).toBe("0");
});

it("a coupon belongs to the day it was given; the chart shows a use on its own day", async () => {
  const campaign = await newCampaign();
  await give(campaign, 3, { ago: 10, status: "used" });
  expect(figures(await page("?period=7"))).toMatchObject({ Berilgan: "0", Ishlatilgan: "0", "Foydalanish darajasi": "–" });
  const html = await page("?period=30");
  expect(figures(html)).toMatchObject({ Berilgan: "3", "Foydalanish darajasi": "100%" });
  const table = html.slice(html.indexOf("Jadval ko'rinishida"));
  const days = [...table.matchAll(/<tr><th scope="row">[^<]+<\/th><td>(\d+)<\/td><td>(\d+)<\/td><\/tr>/g)].map(([, given, used]) => [given, used]);
  expect(days).toHaveLength(30);
  expect(days[1]).toEqual(["0", "3"]);
  expect(days[10]).toEqual(["3", "0"]);
  for (const by of ["week", "month"]) expect(await page(`?period=30&by=${by}`)).toContain(by === "week" ? "haftama-hafta" : "oyma-oy");
});

it("the first and last second of a Tashkent day belong to that day", async () => {
  const campaign = await newCampaign();
  const day = addDays(today, -3);
  await give(campaign, 1, { issuedAt: startOfDay(day) });
  await give(campaign, 1, { issuedAt: new Date(startOfDay(addDays(day, 1)).getTime() - 1) });
  await give(campaign, 1, { issuedAt: startOfDay(addDays(day, 1)) });
  await give(campaign, 1, { issuedAt: new Date(startOfDay(day).getTime() - 1) });
  expect(figures(await page(`?period=dates&from=${day}&to=${day}`)).Berilgan).toBe("2");
});

it("a use that was taken back disappears from the numbers", async () => {
  const campaign = await newCampaign();
  await give(campaign, 1, { status: "used" });
  expect(figures(await page()).Ishlatilgan).toBe("1");
  await undoCoupon("admin", String((await Coupon.findOne().orFail())._id));
  expect(figures(await page())).toMatchObject({ Berilgan: "1", Ishlatilgan: "0", Faol: "1" });
});

it("filters by store, category and one promotion; a name that does not exist is not a filter", async () => {
  const nike = await newCampaign({ store: "nike" });
  const mall = await newCampaign({ store: "" });
  await give(nike, 2);
  await give(mall, 5, { status: "used", usedIn: nike.storeId });
  const given = async (query: string) => figures(await page(query)).Berilgan;
  expect(await given("")).toBe("7");
  expect(await given("?store=nike")).toBe("2");
  expect(await given("?store=mall")).toBe("5");
  const store = await Store.findOne({ slug: "nike" }).populate<{ categoryId: { slug: string } }>("categoryId").orFail();
  expect(await given(`?category=${store.categoryId.slug}`)).toBe("2");
  expect(await given(`?promotion=${mall.id}`)).toBe("5");
  for (const wrong of ["?store=no-such", "?category[$ne]=x", "?promotion=000000000000000000000000", "?store=%24where"]) expect(await given(wrong)).toBe("7");
  // The coupon of the whole mall stands at the store where it was used.
  expect(await page("?store=mall")).toMatch(/<th scope="row">Nike<\/th><td>.*?<\/svg> 5<\/td><td>100%/);
  expect(await page(`?promotion=${mall.id}`)).toContain(`/admin/promotions/${mall.id}/coupons`);
});

it("sorts by the number that was asked for, and keeps the name of a deleted promotion", async () => {
  const many = await newCampaign();
  await CouponCampaign.updateOne({ _id: many.campaign._id }, { "title.uz": "Sinov ko'p" });
  await Promotion.deleteOne({ _id: many.promotion._id });
  const few = await newCampaign({ store: "gucci" });
  await Promotion.updateOne({ _id: few.promotion._id }, { "title.uz": "Sinov oz" });
  await give(many, 10, { status: "used" });
  await give(many, 30);
  await give(few, 2, { status: "used" });
  expect(rows(await page()).slice(0, 2)).toEqual(["Sinov ko'p", "Sinov oz"]);
  expect(rows(await page("?sort=-rate")).slice(0, 2)).toEqual(["Sinov oz", "Sinov ko'p"]);
});

it("keeps the views of a promotion that was deleted without a coupon, and shows none for a hidden store", async () => {
  await look("a".repeat(24), 200, 50);
  const html = await page();
  expect(funnel(html).slice(0, 2)).toEqual([["200", "–"], ["50", "25%"]]);
  expect(html).toContain("O'chirilgan aksiyalar");
  expect(await page("?store=nike")).not.toContain("O'chirilgan aksiyalar");
  await newCampaign({ store: "nike" });
  expect(rows(await page("?store=nike"))).toContain("Sinov 20%");
  await Store.updateOne({ slug: "nike" }, { isActive: false });
  try {
    expect(rows(await page("?store=nike"))).not.toContain("Sinov 20%");
  } finally {
    await Store.updateOne({ slug: "nike" }, { isActive: true });
  }
});

it("without coupons only the views are shown, and nothing is created in the database", async () => {
  switchCoupons("off");
  try {
    for (const name of ["coupons", "couponCampaigns"]) await mongoose.connection.db!.dropCollection(name);
    const [promotion] = await Promotion.find().limit(1);
    await look(String(promotion!._id), 9, 3);
    const html = await page();
    expect(html).toContain("Ko'rish va ochish");
    expect(html).not.toContain("Foydalanish darajasi");
    expect(rows(html)[0]).toBe(promotion!.title.uz);
    expect((await mongoose.connection.db!.listCollections().toArray()).map(({ name }) => name)).not.toContain("coupons");
  } finally {
    switchCoupons();
  }
});
