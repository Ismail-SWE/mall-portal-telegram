import type { Express } from "express";
import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import { addDays, startOfDay, tashkentDay } from "../../src/lib/tashkentTime.js";
import { AuditLog, Cashier, Coupon, CouponCampaign, CouponHolder, Promotion, Store } from "../../src/models/index.js";
import { findSession } from "../../src/services/adminService.js";
import { findCashier, loginCashier } from "../../src/services/cashierService.js";
import { claimCoupon, redeemCoupon } from "../../src/services/couponService.js";
import { loggedIn, prepareAdmin, tryLogin } from "../helpers/admin.js";
import { claimed, person, switchCoupons, ticketFor } from "../helpers/coupons.js";
import { startTestDb } from "../helpers/db.js";

let stop: () => Promise<void>;
let app: Express;
let admin: Awaited<ReturnType<typeof loggedIn>>;
const SECRET = "j".repeat(40);

beforeAll(async () => {
  switchCoupons();
  stop = await startTestDb();
  await connectDb();
  await prepareAdmin();
  await seedDemo();
  app = createApp();
  admin = await loggedIn(app);
});
afterAll(async () => stop());
beforeEach(async () => {
  switchCoupons();
  await AuditLog.deleteMany({});
});

const today = tashkentDay(new Date());
const storeId = async (slug = "nike") => String((await Store.findOne({ slug }).orFail())._id);
const form = async (changes: object = {}) => ({
  title_uz: "Kuponli", title_ru: "С купоном", terms_uz: "Hammasiga", terms_ru: "На всё", storeId: await storeId(), imageUrl: "", discountPercent: "20",
  firstDay: today, lastDay: addDays(today, 10), couponPart: "1", couponOn: "1", couponLimit: "50", couponLastDay: addDays(today, 12), couponRules_uz: "Bir marta", couponRules_ru: "Один раз", ...changes,
});
async function create(changes: object = {}) {
  expect((await admin.post("/admin/promotions", await form(changes))).status).toBe(303);
  const promotion = await Promotion.findOne().sort({ createdAt: -1 }).orFail();
  return { id: String(promotion._id), url: `/admin/promotions/${promotion._id}`, campaign: () => CouponCampaign.findOne({ promotionId: promotion._id }) };
}
const history = async () => (await AuditLog.find().sort({ _id: 1 }).lean()).map(({ action, entityType, fields }) => [action, entityType, ...(fields ?? [])].join(" "));

describe("coupons in the form of a promotion", () => {
  it("are made with the promotion, with a copy of the promise", async () => {
    const { campaign } = await create();
    expect(await campaign()).toMatchObject({
      limit: 50, issued: 0, status: "active", title: { uz: "Kuponli" }, terms: { ru: "На всё" }, storeName: { uz: "Nike" }, discountPercent: 20, rules: { uz: "Bir marta" },
      useUntil: startOfDay(addDays(today, 13)),
    });
  });

  it("are not made without the tick, and go away with it while none was given", async () => {
    const without = await create({ couponOn: undefined });
    expect(await without.campaign()).toBeNull();
    const { url, campaign } = await create();
    await admin.post(url, await form({ couponOn: undefined }));
    expect(await campaign()).toBeNull();
    expect((await history()).at(-1)).toBe("update promotion coupons");
  });

  it.each([
    ["couponLimit", { couponLimit: "0" }], ["couponLimit", { couponLimit: "20001" }], ["couponLimit", { couponLimit: "" }],
    ["couponLastDay", { couponLastDay: "" }], ["couponLastDay", { couponLastDay: addDays(today, -1) }], ["couponRules_ru", { couponRules_ru: "" }],
  ])("need a right %s", async (field, changes) => {
    const answer = await admin.post("/admin/promotions", await form(changes));
    expect(answer.status).toBe(422);
    expect(answer.text).toContain(`href="#${field}"`);
  });

  it("change freely before the first coupon; after it the promise is locked", async () => {
    const { id, url, campaign } = await create();
    await admin.post(url, await form({ discountPercent: "30", storeId: await storeId("gucci"), couponLimit: "5" }));
    expect(await campaign()).toMatchObject({ discountPercent: 30, limit: 5, storeName: { uz: "Gucci" } });
    await claimed(id, 1);

    const now = { discountPercent: "30", storeId: await storeId("gucci"), couponLimit: "5" };
    const refused = await admin.post(url, await form({ ...now, discountPercent: "10", storeId: "", terms_uz: "Boshqa", couponRules_uz: "Boshqa", couponLimit: "0", couponLastDay: addDays(today, 11) }));
    expect(refused.status).toBe(422);
    for (const field of ["couponLimit"]) expect(refused.text).toContain(`href="#${field}"`);
    const again = await admin.post(url, await form({ ...now, discountPercent: "10", storeId: "", terms_uz: "Boshqa", couponRules_uz: "Boshqa", couponLastDay: addDays(today, 11) }));
    for (const field of ["storeId", "discountPercent", "terms_uz", "couponRules_uz", "couponLastDay"]) expect(again.text).toContain(`href="#${field}"`);
    expect((await admin.post(url, await form({ ...now, couponOn: undefined }))).status).toBe(422);
    expect(await campaign()).toMatchObject({ discountPercent: 30, terms: { uz: "Hammasiga" } });

    // The title (a spelling mistake) and more coupons are possible.
    expect((await admin.post(url, await form({ ...now, title_uz: "Tuzatilgan", couponLimit: "9" }))).status).toBe(303);
    expect(await campaign()).toMatchObject({ title: { uz: "Tuzatilgan" }, limit: 9 });
  });

  it("never let the limit fall under the given ones, also when both happen at once", async () => {
    const { id, url, campaign } = await create({ couponLimit: "20" });
    const saving = await form({ couponLimit: "5" });
    await Promise.all([...Array.from({ length: 20 }, (_, i) => claimCoupon(id, person(3000 + i))), admin.post(url, saving)]);
    const after = (await campaign())!;
    expect(after.issued).toBeLessThanOrEqual(after.limit);
    expect(await Coupon.countDocuments({ campaignId: after._id })).toBe(after.issued);
  });

  it("give a later last day also to the coupons that were given", async () => {
    const { id, url } = await create();
    const coupon = await claimed(id, 1);
    await admin.post(url, await form({ couponLastDay: addDays(today, 20) }));
    const until = startOfDay(addDays(today, 21));
    const after = await Coupon.findById(coupon._id).orFail();
    expect(after.expiresAt).toEqual(until);
    expect(after.purgeAt.getTime()).toBeGreaterThan(until.getTime());
    expect((await CouponHolder.findOne({ couponId: coupon._id }).orFail()).purgeAt.getTime()).toBe(until.getTime() + 30 * 24 * 60 * 60 * 1000);
  });

  it("protect the promotion from being deleted once one is given; before that both go", async () => {
    const empty = await create();
    expect((await admin.post(`${empty.url}/delete`)).status).toBe(303);
    expect(await empty.campaign()).toBeNull();
    const { id, url } = await create();
    await claimed(id, 1);
    expect((await admin.post(`${url}/delete`)).status).toBe(422);
    expect(await Promotion.findById(id)).not.toBeNull();
    // Hiding is allowed, and the given coupon still works.
    expect((await admin.post(`${url}/hide`)).status).toBe(303);
  });
});

describe("the page of the coupons", () => {
  it("shows true numbers, stops, goes on, and cancels only the unused ones", async () => {
    const { id, url, campaign } = await create({ couponLimit: "10" });
    const till = { _id: new mongoose.Types.ObjectId(), storeId: new mongoose.Types.ObjectId(await storeId()) };
    const coupons = [];
    for (let i = 0; i < 4; i++) coupons.push(await claimed(id, i));
    await redeemCoupon(till, await ticketFor(till, coupons[0]!));
    const page = (await admin.get(`${url}/coupons`)).text;
    expect([...page.matchAll(/figure-name">([^<]+)<\/span>\s*<strong>(\d+)/g)].map(([, name, number]) => [name, number])).toEqual([["Berilgan", "4"], ["Ishlatilgan", "1"], ["Faol", "3"], ["Muddati tugagan", "0"], ["Bekor qilingan", "0"]]);
    expect(page).toContain("berilganlarning 25% i");

    await admin.post(`${url}/coupons/pause`);
    expect(await claimCoupon(id, person(50))).toEqual({ result: "none" });
    await admin.post(`${url}/coupons/resume`);
    expect(await claimCoupon(id, person(50))).toMatchObject({ result: "new" });
    await admin.post(`${url}/coupons/cancel`);
    expect(await Coupon.countDocuments({ campaignId: (await campaign())!._id, status: "cancelled" })).toBe(4);
    expect(await Coupon.findById(coupons[0]!._id)).toMatchObject({ status: "used" });
    expect((await admin.post(`${url}/coupons/resume`)).headers.location).toContain("done=nothing");
    expect(await history()).toEqual(["create promotion", "update coupons couponsPaused", "update coupons couponsResumed", "update coupons couponsCancelled"]);
    expect((await admin.get("/admin/audit?entity=coupons")).text).toContain("kuponlar bekor qilindi");
  });

  it("cancels all coupons while others are being given: none stays active", async () => {
    const { id, url, campaign } = await create();
    await Promise.all([...Array.from({ length: 30 }, (_, i) => claimCoupon(id, person(4000 + i))), admin.post(`${url}/coupons/cancel`)]);
    expect(await Coupon.countDocuments({ campaignId: (await campaign())!._id, status: "active" })).toBe(0);
  });

  it("finds one coupon, takes its use back and cancels it; not one of another campaign", async () => {
    const [{ id, url }, other] = [await create(), await create()];
    const till = { _id: new mongoose.Types.ObjectId(), storeId: new mongoose.Types.ObjectId(await storeId()) };
    const coupon = await claimed(id, 1);
    await redeemCoupon(till, await ticketFor(till, coupon));
    expect((await admin.get(`${url}/coupons?code=${coupon.code.toLowerCase()}`)).text).toContain("Ishlatilganini qaytarish");
    expect((await admin.get(`${other.url}/coupons?code=${coupon.code}`)).text).toContain("bunday kodli kupon yo&#x27;q".replace("&#x27;", "'"));
    expect((await admin.post(`${other.url}/coupons/undo`, { couponId: String(coupon._id) })).status).toBe(404);
    await admin.post(`${url}/coupons/undo`, { couponId: String(coupon._id) });
    expect(await Coupon.findById(coupon._id)).toMatchObject({ status: "active", undone: [{ by: "admin" }] });
    await admin.post(`${url}/coupons/cancel-one`, { couponId: String(coupon._id) });
    expect(await Coupon.findById(coupon._id)).toMatchObject({ status: "cancelled" });
  });
});

it("a campaign cannot be woken up after its marks are gone", async () => {
  const { id, url, campaign } = await create();
  await claimed(id, 4242);
  await CouponCampaign.updateOne({ promotionId: id }, { useUntil: startOfDay(addDays(today, -31)) });
  expect((await admin.post(url, await form())).status).toBe(422);
  await CouponCampaign.updateOne({ promotionId: id }, { useUntil: startOfDay(addDays(today, -5)) });
  expect((await admin.post(url, await form())).status).toBe(303);
  expect((await campaign())!.useUntil).toEqual(startOfDay(addDays(today, 13)));
});

describe("cashiers", () => {
  const passwordOf = (html: string) => /<strong>([a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4})<\/strong>/.exec(html)?.[1];

  it("get a password that is shown once and never kept", async () => {
    const answer = await admin.post("/admin/cashiers", { name: "Malika", login: "Gucci-Malika", storeId: await storeId("gucci") });
    const password = passwordOf(answer.text)!;
    expect(password).toBeTruthy();
    expect((await admin.get("/admin/cashiers")).text).not.toContain(password);
    expect(JSON.stringify(await Cashier.find().select("+passwordHash").lean())).not.toContain(password.replaceAll("-", ""));
    expect(await loginCashier("gucci-malika", password.toUpperCase(), SECRET)).toBeTruthy();
    expect(await loginCashier("gucci-malika", "wrong", SECRET)).toBeNull();
    const twice = await admin.post("/admin/cashiers", { name: "Boshqa", login: "gucci-malika", storeId: await storeId() });
    expect([twice.status, passwordOf(twice.text)]).toEqual([422, undefined]);
    expect(await history()).toEqual(["create cashier"]);
  });

  it("lose an open login at once: stopped, new password, another store, hidden store", async () => {
    const password = passwordOf((await admin.post("/admin/cashiers", { name: "Ali", login: "ali", storeId: await storeId("adidas") })).text)!;
    const url = `/admin/cashiers/${(await Cashier.findOne({ login: "ali" }).orFail())._id}`;
    const enter = async (word = password) => (await loginCashier("ali", word, SECRET))!;
    let token = await enter();
    expect(await findCashier(token, SECRET)).toMatchObject({ cashier: { name: "Ali", store: { uz: "Adidas" } } });

    await admin.post(url, { name: "Ali", storeId: await storeId("nike") });
    expect(await findCashier(token, SECRET)).toBeNull();
    token = await enter();
    await Store.updateOne({ slug: "nike" }, { isActive: false });
    expect(await findCashier(token, SECRET)).toBeNull();
    await Store.updateOne({ slug: "nike" }, { isActive: true });
    expect(await findCashier(token, SECRET)).not.toBeNull();
    await admin.post(`${url}/stop`);
    expect(await findCashier(token, SECRET)).toBeNull();
    expect(await loginCashier("ali", password, SECRET)).toBeNull();
    await admin.post(`${url}/resume`);
    expect(await findCashier(token, SECRET)).toBeNull();
    const next = passwordOf((await admin.post(`${url}/password`)).text)!;
    expect(await loginCashier("ali", password, SECRET)).toBeNull();
    expect(await enter(next)).toBeTruthy();
  });

  it("cannot use their login as an admin, and an admin's is no cashier's", async () => {
    const password = passwordOf((await admin.post("/admin/cashiers", { name: "Vali", login: "vali", storeId: await storeId() })).text)!;
    expect(await findSession((await loginCashier("vali", password, SECRET))!, SECRET)).toBeNull();
    const cookie = String((await tryLogin(app)).headers["set-cookie"]![0]);
    expect(await findCashier(/mm_admin=([^;]+)/.exec(cookie)![1]!, SECRET)).toBeNull();
    // Even with the number of a real admin inside.
    expect((await admin.get("/admin/cashiers")).status).toBe(200);
  });

  it("keep their store from being deleted", async () => {
    await admin.post("/admin/cashiers", { name: "Olim", login: "olim", storeId: await storeId("dior") });
    await Promotion.deleteMany({ storeId: await storeId("dior") });
    expect((await admin.post(`/admin/stores/${await storeId("dior")}/delete`)).status).toBe(422);
  });
});

it("without COUPONS the panel looks and works as before", async () => {
  switchCoupons("off");
  const old = createApp();
  const session = await loggedIn(old);
  const page = (await session.get("/admin/promotions/new")).text;
  expect(page).not.toContain("coupon");
  expect(page).not.toContain("Kassirlar");
  expect((await session.get("/admin/cashiers")).status).toBe(404);
  const promotion = await CouponCampaign.findOne().orFail();
  expect((await session.get(`/admin/promotions/${promotion.promotionId}/coupons`)).status).toBe(404);
});
