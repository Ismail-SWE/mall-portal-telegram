import type { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import { CouponCampaign } from "../../src/models/index.js";
import { newCampaign, switchCoupons } from "../helpers/coupons.js";
import { startTestDb } from "../helpers/db.js";

let stop: () => Promise<void>;
let app: Express;
let id: string;

beforeAll(async () => {
  switchCoupons();
  stop = await startTestDb();
  await connectDb();
  await seedDemo();
  app = createApp();
  // It ends long after the other promotion of this store, and still has to be the one that is shown.
  ({ id } = await newCampaign({ store: "gucci", days: 300 }));
});
afterAll(async () => stop());
beforeEach(async () => {
  switchCoupons();
  await CouponCampaign.updateOne({ promotionId: id }, { limit: 100 });
});

const read = async (path: string) => (await request(app).get(path).expect(200)).text;
const count = (text: string, part: string) => text.split(part).length - 1;
// Not only the names: the styles stand in the page too.
const WORD = 'class="coupon-word';
const MARK = /class="(coupon-|legend-coupon)/;
const PAGES = ["/uz/map?store=gucci", "/uz/journey", "/uz/journey?stores=lego,gucci&from=1", "/uz/for-you?aim=browse&categories=women"];

it("the map draws a ticket for the store with a coupon, says it, and leads to the promotion", async () => {
  const page = await read("/uz/map?store=gucci");
  // Once in the wide drawing and once in the one for a phone.
  expect(count(page, 'class="coupon-ticket"')).toBe(2);
  expect(page).toMatch(/aria-label="Gucci, [^"]*Sinov 20%, Kupon"/);
  expect(page).toContain('href="/uz/stores/gucci#promotions">Kupon olish');
  expect(page).toContain('class="legend-coupon');
  expect(await read("/uz/stores/gucci")).toContain('id="promotions"');
  expect(await read("/ru/map?store=gucci")).toContain('#promotions">Получить купон');
  // On the other floor there is no coupon, so its legend does not speak of one.
  expect(await read("/uz/map?floor=2")).not.toContain('class="legend-coupon');
});

it("the journey marks the store while it is chosen and in the order, but not after the visit", async () => {
  const chooser = await read("/uz/journey");
  expect(count(chooser, WORD)).toBe(1);
  expect(chooser).toMatch(/value="gucci">Gucci <span class="coupon-word">Kupon/);
  expect(count(await read("/uz/journey?stores=lego,gucci&from=1"), WORD)).toBe(1);
  expect(await read("/uz/journey?stores=lego,gucci&done=gucci&from=1")).not.toContain(WORD);
});

it("'for you' shows the promotion with a coupon first", async () => {
  const section = await read("/uz/for-you?aim=browse&categories=women");
  expect(count(section, WORD)).toBe(2);
  expect(section.slice(section.indexOf("for-you-deals"))).toContain("Sinov 20%");
});

it.each([
  ["the coupons are used up", () => CouponCampaign.updateOne({ promotionId: id }, { limit: 0 }, { runValidators: false })],
  ["coupons are only accepted, not given", () => void (process.env.COUPONS = "redeem")],
  ["coupons are off", () => void (process.env.COUPONS = "")],
])("no mark anywhere when %s", async (_, change) => {
  await change();
  for (const path of PAGES) expect(await read(path), path).not.toMatch(MARK);
});
