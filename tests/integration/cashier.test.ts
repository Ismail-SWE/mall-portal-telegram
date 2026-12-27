import type { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import { Cashier, Coupon, Store } from "../../src/models/index.js";
import { loggedIn, ORIGIN, prepareAdmin } from "../helpers/admin.js";
import { claimed, livePin, newCampaign, switchCoupons } from "../helpers/coupons.js";
import { startTestDb } from "../helpers/db.js";

let stop: () => Promise<void>;
let app: Express;
let admin: Awaited<ReturnType<typeof loggedIn>>;
let campaign: Awaited<ReturnType<typeof newCampaign>>;
let people = 5000;

beforeAll(async () => {
  switchCoupons();
  stop = await startTestDb();
  await connectDb();
  await prepareAdmin();
  await seedDemo();
  app = createApp();
  admin = await loggedIn(app);
  campaign = await newCampaign({ limit: 1000 });
});
afterAll(async () => stop());
beforeEach(() => switchCoupons());

let made = 0;
// Made in the admin panel, as in life. Every test has its own cashier, so the counted tries do not meet.
async function newCashier(store = "nike") {
  const login = `till-${++made}`;
  const storeId = String((await Store.findOne({ slug: store }).orFail())._id);
  const { text } = await admin.post("/admin/cashiers", { name: "Malika", login, storeId });
  const password = /<dt>Parol<\/dt><dd><strong>([^<]+)</.exec(text)![1]!;
  return { login, password, id: String((await Cashier.findOne({ login }).orFail())._id) };
}
const tryLogin = (fields: object, origin = ORIGIN) => request(app).post("/cashier/login").set("Origin", origin).type("form").send(fields);

async function atTill(store?: string) {
  const cashier = await newCashier(store);
  const answer = await tryLogin(cashier);
  expect(answer.status).toBe(303);
  const setCookie = String(answer.headers["set-cookie"]![0]);
  const cookie = setCookie.split(";")[0]!;
  const get = (path: string) => request(app).get(path).set("Cookie", cookie);
  const csrf = /name="csrf" value="([^"]+)"/.exec((await get("/cashier")).text)![1]!;
  const post = (path: string, fields: object = {}, origin = ORIGIN) => request(app).post(path).set("Cookie", cookie).set("Origin", origin).type("form").send({ csrf, ...fields });
  return { ...cashier, setCookie, cookie, get, post };
}
type Coupon_ = Awaited<ReturnType<typeof claimed>>;
const newCoupon = () => claimed(campaign.id, ++people);
const typed = (coupon: Coupon_) => `${coupon.code} ${livePin(coupon)}`;
const field = (html: string, name: string) => new RegExp(`name="${name}" value="([^"]+)"`).exec(html)?.[1];
const statusOf = async (coupon: Coupon_) => (await Coupon.findById(coupon._id).orFail()).status;

describe("the way in", () => {
  it("is closed without coupons and without a login", async () => {
    expect((await request(app).get("/cashier")).headers.location).toBe("/cashier/login");
    expect((await request(app).get("/cashier/history")).status).toBe(302);
    expect((await request(app).post("/cashier/redeem").set("Origin", ORIGIN)).status).toBe(401);
    process.env.COUPONS = "";
    expect((await request(createApp()).get("/cashier/login")).status).toBe(404);
  });

  it("still works when no more coupons are given", async () => {
    switchCoupons("redeem");
    expect((await request(createApp()).get("/cashier/login")).status).toBe(200);
  });

  it("gives a cookie only for the panel", async () => {
    const { setCookie, get } = await atTill();
    expect(setCookie).toMatch(/^mm_cashier=.+Path=\/cashier;.*HttpOnly; SameSite=Strict/);
    const real = await request(app).post("/cashier/login").set({ Origin: ORIGIN, Host: "mall.example" }).type("form").send(await newCashier());
    expect(real.headers["set-cookie"]![0]).toContain("; Secure");
    const page = await get("/cashier");
    expect(page.headers).toMatchObject({ "cache-control": "no-store", "permissions-policy": "camera=(self)" });
    expect(page.headers["content-security-policy"]).toContain("script-src 'self'");
    expect(page.text).toContain("Nike");
  });

  it("does not open the admin panel, nor the admin's cookie this one", async () => {
    const { cookie } = await atTill();
    expect((await request(app).get("/admin").set("Cookie", cookie.replace("mm_cashier", "mm_admin"))).headers.location).toBe("/admin/login");
    expect((await request(app).get("/cashier").set("Cookie", admin.cookie.replace("mm_admin", "mm_cashier"))).headers.location).toBe("/cashier/login");
  });

  it("says the same for a wrong login and a wrong password, and nobody can lock a cashier out", async () => {
    const cashier = await newCashier();
    const wrong = await tryLogin({ ...cashier, password: "wrong" });
    expect(wrong.status).toBe(401);
    expect((await tryLogin({ login: "nobody", password: "wrong" })).text).toBe(wrong.text.replace(cashier.login, "nobody"));
    for (let i = 0; i < 12; i++) await tryLogin({ ...cashier, password: "wrong" });
    expect((await tryLogin(cashier)).status).toBe(303);
  });

  it("refuses a form of another site and one without the token", async () => {
    expect((await tryLogin(await newCashier(), "https://evil.example")).status).toBe(403);
    const { post } = await atTill();
    expect((await post("/cashier/check", {}, "https://evil.example")).status).toBe(403);
    expect((await post("/cashier/check", { csrf: "x" })).status).toBe(403);
  });

  it("closes at once: going out, a new password, switched off", async () => {
    const out = await atTill();
    await out.post("/cashier/logout");
    expect((await out.get("/cashier")).status).toBe(302);
    const other = await atTill();
    await admin.post(`/admin/cashiers/${other.id}/password`);
    expect((await other.get("/cashier")).status).toBe(302);
    const off = await atTill();
    await admin.post(`/admin/cashiers/${off.id}/stop`);
    expect((await off.post("/cashier/check")).status).toBe(401);
  });

  it("speaks Russian when asked", async () => {
    const { headers } = await request(app).get("/cashier/language/ru");
    expect((await request(app).get("/cashier/login").set("Cookie", String(headers["set-cookie"]![0]).split(";")[0]!)).text).toContain("Вход для кассира");
  });
});

describe("a coupon at the till", () => {
  it("is not used by looking at it, only by confirming", async () => {
    const { get, post } = await atTill();
    const coupon = await newCoupon();
    const looked = await post("/cashier/check", { code: typed(coupon) });
    expect(looked.status).toBe(200);
    expect(looked.text).toContain("−20%");
    expect(await statusOf(coupon)).toBe("active");
    const ticket = field(looked.text, "ticket");
    const done = await post("/cashier/redeem", { ticket });
    expect(done.text).toContain("Tasdiqlandi");
    expect(await statusOf(coupon)).toBe("used");
    // The answer was lost and the cashier pressed again.
    expect((await post("/cashier/redeem", { ticket })).text).toContain("Tasdiqlandi");
    const again = await post("/cashier/check", { code: typed(coupon) });
    expect(again.status).toBe(409);
    expect(again.text).toContain("Bu kupon ishlatib bo&#x27;lingan");
    expect(again.text).toMatch(/Bugun, \d\d:\d\d da/);
    expect((await get("/cashier/history")).text).toContain(`${coupon.code.slice(0, 4)} ${coupon.code.slice(4)}`);
  });

  it("can be given back once, by the one who confirmed it", async () => {
    const [mine, other] = [await atTill(), await atTill()];
    const coupon = await newCoupon();
    const confirm = async () => mine.post("/cashier/redeem", { ticket: field((await mine.post("/cashier/check", { code: typed(coupon) })).text, "ticket") });
    const couponId = field((await confirm()).text, "couponId");
    expect((await other.post("/cashier/undo", { couponId })).status).toBe(409);
    expect((await mine.post("/cashier/undo", { couponId })).text).toContain("Qaytarildi");
    expect(await statusOf(coupon)).toBe("active");
    // The answer was lost and the cashier pressed again.
    expect((await mine.post("/cashier/undo", { couponId })).text).toContain("Qaytarildi");
    expect((await other.post("/cashier/undo", { couponId })).status).toBe(409);
    const second = await confirm();
    expect(second.text).toContain("Tasdiqlandi");
    expect(second.text).not.toContain("Adashdim");
    expect((await mine.post("/cashier/undo", { couponId })).status).toBe(409);
    expect((await mine.post("/cashier/undo", { couponId: "x" })).status).toBe(409);
  });

  it("is refused with old digits, in another store and half typed", async () => {
    const { post } = await atTill();
    const coupon = await newCoupon();
    const old = await post("/cashier/check", { code: `${coupon.code}${livePin(coupon, Date.now() - 5 * 60_000)}` });
    expect(old.text).toContain("Kod eskirgan");
    expect((await post("/cashier/check", { code: coupon.code })).status).toBe(422);
    const gucci = await atTill("gucci");
    expect((await gucci.post("/cashier/check", { code: typed(coupon) })).text).toContain("Boshqa do&#x27;kon kuponi");
    const { text } = await post("/cashier/check", { code: typed(coupon) });
    expect((await gucci.post("/cashier/redeem", { ticket: field(text, "ticket") })).status).toBe(409);
    expect(await statusOf(coupon)).toBe("active");
  });

  it("cannot be guessed: 30 wrong codes and this cashier waits, the others work", async () => {
    const [guesser, other] = [await atTill(), await atTill()];
    const coupon = await newCoupon();
    for (let i = 0; i < 30; i++) {
      // Right codes in between are not counted.
      if (i % 10 === 0) expect((await guesser.post("/cashier/check", { code: typed(coupon) })).status).toBe(200);
      expect((await guesser.post("/cashier/check", { code: `ZZZZZZZZ${1000 + i}` })).status).toBe(409);
    }
    expect((await guesser.post("/cashier/check", { code: typed(coupon) })).status).toBe(429);
    expect((await other.post("/cashier/check", { code: typed(coupon) })).status).toBe(200);
  });

  it("shows typed text only as text", async () => {
    const { post } = await atTill();
    expect((await post("/cashier/check", { code: '"><script>' })).text).not.toContain("<script>");
  });
});

// Last: it uses up the address of all tests.
describe("a flood", () => {
  it("stays open for the cashiers inside while somebody floods the login page", async () => {
    const { get } = await atTill();
    const flood = async () => (await request(app).get("/cashier/login")).status;
    let last = 200;
    for (let i = 0; i < 20 && last !== 429; i++) last = Math.max(...(await Promise.all(Array.from({ length: 50 }, flood))));
    expect(last).toBe(429);
    expect((await get("/cashier")).status).toBe(200);
  });
});
