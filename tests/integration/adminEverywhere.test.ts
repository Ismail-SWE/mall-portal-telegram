import type { Bot } from "grammy";
import request from "supertest";
import { afterAll, beforeAll, expect, it } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { type BotContext, createBot } from "../../src/bot/bot.js";
import { connectDb } from "../../src/db.js";
import { Category, MallSettings, Promotion, Store } from "../../src/models/index.js";
import { loggedIn, prepareAdmin } from "../helpers/admin.js";
import { startTestDb } from "../helpers/db.js";

// F12: the site and the bot show a change of the admin at the very next request.
let stop: () => Promise<void>;
const app = createApp();
let admin: Awaited<ReturnType<typeof loggedIn>>;
let bot: Bot<BotContext>;
let said = "";
let updateId = 0;

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
  await prepareAdmin();
  await seedDemo();
  admin = await loggedIn(app);
  bot = createBot(`1:${"a".repeat(35)}`, "https://mall.example", { botInfo: { id: 1, is_bot: true, first_name: "T", username: "test_bot" } as Bot["botInfo"] });
  bot.api.config.use(async (_previous, method, payload) => {
    if (method !== "answerCallbackQuery") said += JSON.stringify(payload);
    return { ok: true, result: true } as any;
  });
});
afterAll(async () => stop());

const from = { id: 7, is_bot: false, first_name: "Ism", language_code: "uz" };
const chat = { id: 7, type: "private", first_name: "Ism" };
async function tap(data: string) {
  said = "";
  await bot.handleUpdate({ update_id: ++updateId, callback_query: { id: "1", chat_instance: "1", from, data, message: { message_id: 1, date: 1, chat, text: "Menyu" } } } as any);
  return said;
}
async function write(text: string) {
  said = "";
  await bot.handleUpdate({ update_id: ++updateId, message: { message_id: updateId, date: 0, chat, from, text } } as any);
  return said;
}
const site = async (path: string) => (await request(app).get(path)).text;

const fields = async () => {
  const category = await Category.findOne({ slug: "shoes" }).orFail();
  return {
    name_uz: "Yulduz", name_ru: "Юлдуз", description_uz: "Oyoq kiyimlar", description_ru: "Обувь", hours_uz: "", hours_ru: "", categoryId: String(category._id),
    zoneId: "z-1-07", keywords: "etikcha", phone: "+998901112233", telegramUrl: "", imageUrl: "/img/photos/promo-shoes.webp",
  };
};

it("a new store, its new phone, hiding and showing", async () => {
  await admin.post("/admin/stores", await fields()).expect(303);
  for (const text of [await site("/uz/stores"), await site("/uz/stores/yulduz"), await site("/uz/map?store=yulduz"), await site("/api/search?q=etikcha&lang=uz"), await write("etikcha"), await tap("category:shoes"), await tap("store:yulduz")]) {
    expect(text).toContain("Yulduz");
  }
  const { _id } = await Store.findOne({ slug: "yulduz" }).orFail();
  await admin.post(`/admin/stores/${_id}`, { ...(await fields()), phone: "+998904445566" }).expect(303);
  expect(await site("/uz/stores/yulduz")).toContain("+998904445566");
  expect((await tap("store:yulduz")).replace(/\D/g, "")).toContain("998904445566");

  await admin.post(`/admin/stores/${_id}/hide`).expect(303);
  expect(await site("/uz/stores")).not.toContain("Yulduz");
  expect(await tap("category:shoes")).not.toContain("Yulduz");
  expect(await tap("store:yulduz")).not.toContain("Yulduz");
  await admin.post(`/admin/stores/${_id}/show`).expect(303);
  expect(await tap("store:yulduz")).toContain("Yulduz");
});

it("a promotion, a category and the details of the mall", async () => {
  const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  await admin.post("/admin/promotions", { title_uz: "Bahor bayrami", title_ru: "Весна", terms_uz: "Hammaga", terms_ru: "Всем", storeId: "", imageUrl: "", discountPercent: "", firstDay: day(-1), lastDay: day(5) }).expect(303);
  expect(await site("/uz/promotions")).toContain("Bahor bayrami");
  expect(await tap("promotions")).toContain("Bahor bayrami");
  const promotion = await Promotion.findOne({ "title.uz": "Bahor bayrami" }).orFail();
  await admin.post(`/admin/promotions/${promotion._id}/hide`).expect(303);
  expect(await site("/uz/promotions")).not.toContain("Bahor bayrami");
  expect(await tap("promotions")).not.toContain("Bahor bayrami");

  const category = await Category.findOne({ slug: "shoes" }).orFail();
  await admin.post(`/admin/categories/${category._id}`, { name_uz: "Poyabzallar", name_ru: category.name.ru, order: String(category.order) }).expect(303);
  expect(await site("/uz")).toContain("Poyabzallar");
  expect(await tap("find")).toContain("Poyabzallar");

  const mall = await MallSettings.findOne().orFail();
  await admin.post("/admin/settings", {
    name_uz: mall.name.uz, name_ru: mall.name.ru, about_uz: mall.about.uz, about_ru: mall.about.ru, address_uz: "Bog'bon 9", address_ru: "Богбон 9",
    hours_uz: "Har kuni 09:15", hours_ru: "Ежедневно 09:15", phone: "+998907778899", telegramUrl: "", mapUrl: "",
  }).expect(303);
  expect(await site("/uz/about")).toContain("09:15");
  expect(await tap("visit")).toContain("09:15");
  expect((await tap("contact")).replace(/\D/g, "")).toContain("998907778899");
});
