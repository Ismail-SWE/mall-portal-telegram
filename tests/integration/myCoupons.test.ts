import type { Bot } from "grammy";
import type { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { type BotContext, createBot } from "../../src/bot/bot.js";
import { messages } from "../../src/i18n/index.js";
import { connectDb } from "../../src/db.js";
import { Coupon, CouponCampaign, CouponHolder, StatDay, Store } from "../../src/models/index.js";
import { redeemCoupon } from "../../src/services/couponService.js";
import { forgetNames } from "../../src/services/statsService.js";
import { newCampaign, switchCoupons, ticketFor } from "../helpers/coupons.js";
import { startTestDb } from "../helpers/db.js";
import { BOT_TOKEN, initData } from "../helpers/initData.js";
import mongoose from "mongoose";

const BASE = "https://mall.example";
let stop: () => Promise<void>;
let app: Express;
let people = 9000;

beforeAll(async () => {
  switchCoupons();
  process.env.BOT_TOKEN = BOT_TOKEN;
  process.env.PUBLIC_BASE_URL = BASE;
  stop = await startTestDb();
  await connectDb();
  await seedDemo();
  app = createApp();
});
afterAll(async () => stop());
beforeEach(() => switchCoupons());

const signedBy = (id: number, changes = {}) => `tma ${initData(id, changes)}`;
const list = (id: number, lang = "uz") => request(app).get(`/api/coupons?lang=${lang}`).set("Authorization", signedBy(id));
const claim = (id: number, promotionId: unknown, headers: Record<string, string> = {}) =>
  request(app).post("/api/coupons?lang=uz").set({ Host: "mall.example", Origin: BASE, Authorization: signedBy(id), ...headers }).send({ promotionId });

// First: the others make the collections.
it("asking what a person has makes nothing in the database", async () => {
  const names = async () => (await mongoose.connection.db!.listCollections().toArray()).map(({ name }) => name).sort();
  const before = await names();
  const { countActiveCoupons } = await import("../../src/services/couponService.js");
  expect(before).not.toContain("coupons");
  expect(await countActiveCoupons(1)).toBe(0);
  expect(await names()).toEqual(before);
});

describe("the coupons of a person", () => {
  it("are given once and shown only to that person", async () => {
    const { id } = await newCampaign();
    const [me, other] = [++people, ++people];
    const first = await claim(me, id);
    expect(first.body).toMatchObject({ result: "new", coupons: [{ state: "active", discount: "−20%", title: "Sinov 20%", store: "Nike" }] });
    expect(first.headers["cache-control"]).toBe("no-store");
    expect((await claim(me, id)).body).toMatchObject({ result: "same", id: first.body.id });
    expect((await list(me, "ru")).body.coupons[0]).toMatchObject({ id: first.body.id, title: "Тест 20%", key: expect.any(String), mapUrl: "/ru/map?store=nike" });
    expect((await list(other)).body.coupons).toEqual([]);
    // Nothing in the database names the person.
    const all = JSON.stringify(await Promise.all([Coupon, CouponHolder, CouponCampaign].map((model: mongoose.Model<any>) => model.find().lean())));
    expect(all).not.toContain(String(me));
  });

  it("need Telegram's signature, not too old", async () => {
    const { id } = await newCampaign();
    expect((await request(app).get("/api/coupons")).body).toEqual({ error: "wrong" });
    expect((await claim(1, id, { Authorization: `${signedBy(1)}0` })).status).toBe(401);
    const old = signedBy(1, { auth_date: String(Math.floor(Date.now() / 1000) - 4 * 3600) });
    expect((await claim(1, id, { Authorization: old })).body).toEqual({ error: "old" });
    expect(await Coupon.countDocuments({ campaignId: (await CouponCampaign.findOne({ promotionId: id }))!._id })).toBe(0);
  });

  it("are not given from another site or for a strange number", async () => {
    const { id } = await newCampaign();
    expect((await claim(1, id, { Origin: "https://evil.example" })).status).toBe(403);
    for (const wrong of ["x", { $ne: null }, null, `${id}0`]) expect((await claim(1, wrong)).status).toBe(400);
    expect((await claim(1, "0".repeat(24))).body.result).toBe("none");
  });

  it("lose the key when they are used, and keep the promise when the store is hidden", async () => {
    const { id, storeId } = await newCampaign({ store: "gucci" });
    const me = ++people;
    const { body } = await claim(me, id);
    const till = { _id: new mongoose.Types.ObjectId(), storeId };
    await redeemCoupon(till, await ticketFor(till, body.coupons[0]));
    await Store.updateOne({ _id: storeId }, { $set: { isActive: false } });
    const [coupon] = (await list(me)).body.coupons;
    await Store.updateOne({ _id: storeId }, { $set: { isActive: true } });
    expect(coupon).toMatchObject({ state: "used", store: "Gucci", mapUrl: "", title: "Sinov 20%" });
    expect(coupon).not.toHaveProperty("key");
    expect(coupon.note).toMatch(/\d\d:\d\d da ishlatilgan/);
  });

  it("notes who does not want to be counted", async () => {
    const { id } = await newCampaign();
    const { body } = await claim(++people, id, { Cookie: "mm_nostats=1" });
    expect(await Coupon.findById(body.id)).toMatchObject({ counted: false, channel: "miniapp" });
  });

  it("limits one person, not the others at the same address", async () => {
    const me = ++people;
    for (let i = 0; i < 40; i++) await list(me);
    expect((await list(me)).status).toBe(429);
    expect((await list(++people)).status).toBe(200);
  });
});

describe("the pages", () => {
  it("show the button while there are coupons", async () => {
    const { id, campaign } = await newCampaign({ limit: 1 });
    const button = `data-claim="${id}"`;
    expect((await request(app).get("/uz/promotions")).text).toContain(button);
    expect((await request(app).get("/ru/stores/nike")).text).toContain(button);
    expect((await request(app).get("/uz")).text).toContain("coupon-mark");
    await CouponCampaign.updateOne({ _id: campaign._id }, { issued: 1 });
    expect((await request(app).get("/uz/promotions")).text).not.toContain(button);
  });

  it("the page of the coupons is one for all and leads to the bot", async () => {
    const { id } = await newCampaign();
    const page = await request(app).get(`/uz/coupons?promotion=${id}`);
    expect(page.status).toBe(200);
    expect(page.headers["x-robots-tag"]).toBe("noindex");
    expect(page.text).toContain(`?start&#x3D;c_${id}`);
    expect((await request(app).get('/uz/coupons?promotion="><script>')).text).toContain("?start&#x3D;coupons");
    // The steps are for who has not chosen a promotion yet: with one the bot gives the coupon at once.
    expect(page.text).not.toContain("coupon-steps");
    expect((await request(app).get("/uz/coupons")).text).toContain("coupon-steps");
  });

  it("the steps name the buttons as the bot writes them", () => {
    for (const { coupons, bot } of [messages.uz, messages.ru]) {
      const [open, promotions, get, qr, mine] = coupons.steps;
      expect(open).toContain(`«${coupons.open}»`);
      expect(promotions).toContain(`«🎁 ${bot.promotions}»`);
      expect(get).toContain(`«🎟️ ${bot.coupons.get.split(":")[0]}»`);
      expect(qr).toContain(`«🎟️ ${bot.coupons.open}»`);
      expect(mine).toContain(`«🎟️ ${bot.coupons.button}»`);
    }
  });

  it("disappear with the switch; with redeem only new coupons do", async () => {
    const { id } = await newCampaign();
    const me = ++people;
    await claim(me, id);
    switchCoupons("redeem");
    expect((await request(app).get("/uz/promotions")).text).not.toContain("data-claim=");
    expect((await list(me)).body.coupons).toHaveLength(1);
    expect((await claim(++people, id)).body.result).toBe("none");
    process.env.COUPONS = "";
    const off = createApp();
    expect((await request(off).get("/uz/coupons")).status).toBe(404);
    expect((await request(off).get("/api/coupons")).status).toBe(404);
    expect((await request(off).get("/uz/promotions")).text).not.toContain("/coupons");
  });
});

describe("the bot", () => {
  const botInfo = { id: 1, is_bot: true, first_name: "Test", username: "test_bot" } as Bot["botInfo"];
  let updates = 50_000;
  function chatWith(id: number) {
    const bot: Bot<BotContext> = createBot(BOT_TOKEN, BASE, { botInfo });
    const sent: any[] = [];
    bot.api.config.use(async (_previous, method, payload) => {
      if (method !== "answerCallbackQuery") sent.push(payload);
      return { ok: true, result: true } as any;
    });
    const chat = { id, type: "private" as const, first_name: "Ism" };
    const from = { id, is_bot: false, first_name: "Ism", language_code: "uz" };
    const send = async (update: object) => {
      sent.length = 0;
      await bot.handleUpdate({ update_id: ++updates, ...update } as any);
      const { text, reply_markup } = sent.at(-1);
      return { text: text as string, buttons: reply_markup.inline_keyboard.flat() as { text: string; callback_data?: string; web_app?: { url: string } }[] };
    };
    return {
      write: (text: string) => send({ message: { message_id: updates, date: 0, chat, from, text, entities: [{ type: "bot_command", offset: 0, length: /^\/\w+/.exec(text)![0].length }] } }),
      tap: (data: string) => send({ callback_query: { id: "1", from, chat_instance: "1", data, message: { message_id: 1, date: 1, chat, text: "x" } } }),
    };
  }

  it("gives the same coupon as the Mini App, from the link of the site", async () => {
    // Ends first, so it stands among the promotions that the bot shows.
    const { id } = await newCampaign({ days: 0.5 });
    const me = ++people;
    const { write, tap } = chatWith(me);
    const answer = await write(`/start c_${id}`);
    expect(answer.text).toContain("Kuponingiz tayyor");
    const { coupons } = (await list(me)).body;
    expect(coupons).toHaveLength(1);
    expect(answer.buttons[0]!.web_app!.url).toBe(`${BASE}/uz/coupons?coupon=${coupons[0].id}`);
    expect((await tap(`coupon:${id}`)).text).toContain("sizda bor");
    expect((await write("/coupons")).text).toContain("1");
    expect((await write("/promotions")).buttons.map((button) => button.callback_data)).toContain(`coupon:${id}`);
  });

  it("counts what the bot has shown as seen, and a tap on the coupon as opened, but not the link that was counted on the site", async () => {
    process.env.STATS = "on";
    try {
      const { id } = await newCampaign({ days: 0.4 });
      forgetNames();
      await StatDay.deleteMany();
      const { write, tap } = chatWith(++people);
      await write(`/start c_${id}`);
      const shown = (await write("/promotions")).text;
      await tap(`coupon:${id}`);
      await vi.waitFor(async () => {
        const [day] = await StatDay.find({ channel: "bot" }).lean<{ bot: object; promotions: Record<string, object> }[]>();
        expect(day!.bot).toEqual({ start: 1, promotions: 1, coupons: 1 });
        expect(day!.promotions[id]).toEqual({ seen: 1, opened: 1 });
        // The message shows 8 of them; the others were not seen.
        expect(Object.keys(day!.promotions)).toHaveLength(shown.split("\n\n").length - 1);
      });
    } finally {
      delete process.env.STATS;
    }
  });

  it("/delete asks first while there is an active coupon, then breaks every link", async () => {
    const { id } = await newCampaign();
    const me = ++people;
    const { write, tap } = chatWith(me);
    const couponId = (await claim(me, id)).body.id;
    const question = await write("/delete");
    expect(question.buttons[0]!.callback_data).toBe("delete:yes");
    expect((await list(me)).body.coupons).toHaveLength(1);
    expect((await tap("delete:yes")).text).toContain("bekor qilindi");
    expect((await list(me)).body.coupons).toEqual([]);
    expect(await Coupon.findById(couponId).select("+key")).toMatchObject({ status: "cancelled", key: undefined });
    expect((await claim(me, id)).body.result).toBe("deleted");
    // Nothing left to lose: no question.
    expect((await write("/delete")).text).toContain("o'chirildi");
  });

  it("keeps the coupons when the visitor blocks the bot", async () => {
    const { id } = await newCampaign();
    const me = ++people;
    await claim(me, id);
    const bot = createBot(BOT_TOKEN, BASE, { botInfo });
    const member = (status: string) => ({ user: botInfo, status });
    await bot.handleUpdate({ update_id: ++updates, my_chat_member: { chat: { id: me, type: "private" }, from: { id: me }, date: 0, old_chat_member: member("member"), new_chat_member: member("kicked") } } as any);
    expect((await list(me)).body.coupons).toHaveLength(1);
  });

  it("knows nothing about coupons while they are off, but /delete still reaches them", async () => {
    const { id } = await newCampaign();
    const me = ++people;
    await claim(me, id);
    process.env.COUPONS = "";
    const { write, tap } = chatWith(me);
    const menu = await write(`/start c_${id}`);
    expect(menu.buttons.map((button) => button.callback_data)).not.toContain("coupons");
    expect((await tap("coupons")).text).toBe((await write("/menu")).text);
    expect((await write("/delete")).buttons[0]!.callback_data).toBe("delete:yes");
  });
});
