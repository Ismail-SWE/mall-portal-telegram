import type { Bot } from "grammy";
import { GrammyError } from "grammy";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { type BotContext, createBot } from "../../src/bot/bot.js";
import { connectDb } from "../../src/db.js";
import { BotChat, Category, MallSettings, Promotion, StatDay, StatReceipt, Store } from "../../src/models/index.js";
import { saveChatStats } from "../../src/services/botChatService.js";
import { switchCoupons } from "../helpers/coupons.js";
import { startTestDb } from "../helpers/db.js";

const BASE = "https://mall.example";
const CHAT = 7;
const botInfo = { id: 1, is_bot: true, first_name: "Test", username: "test_bot" } as Bot["botInfo"];

let stop: () => Promise<void>;
let bot: Bot<BotContext>;
let sent: { method: string; payload: any }[];
// Telegram's answer to a method: a refusal with this text.
let refuse: Record<string, string>;
let updateId = 0;

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
  await seedDemo();
  await BotChat.init();
});
afterAll(async () => stop());

beforeEach(async () => {
  await BotChat.deleteMany();
  sent = [];
  refuse = {};
  // A new bot for each test, so the limit of one test does not reach the next.
  bot = createBot(`1:${"a".repeat(35)}`, BASE, { botInfo });
  bot.api.config.use(async (_previous, method, payload) => {
    sent.push({ method, payload });
    if (refuse[method]) throw new GrammyError("refused", { ok: false, error_code: 400, description: refuse[method] }, method, payload as any);
    return { ok: true, result: true } as any;
  });
});

const from = (language: string) => ({ id: CHAT, is_bot: false, first_name: "Ism", username: "secret_name", language_code: language });
const chat = { id: CHAT, type: "private" as const, first_name: "Ism" };

async function write(text: string, language = "uz") {
  const command = /^\/\w+/.exec(text)?.[0];
  sent.length = 0;
  await bot.handleUpdate({
    update_id: ++updateId,
    message: { message_id: updateId, date: 0, chat, from: from(language), text, ...(command && { entities: [{ type: "bot_command", offset: 0, length: command.length }] }) },
  } as any);
  return said();
}

async function tap(data: string, language = "uz", message: object = { text: "Menyu" }) {
  sent.length = 0;
  await bot.handleUpdate({
    update_id: ++updateId,
    callback_query: { id: "1", chat_instance: "1", from: from(language), data, message: { message_id: 1, date: 1, chat, ...message } },
  } as any);
  return said();
}

// The last thing the visitor sees.
function said() {
  const { method, payload } = sent.filter((call) => call.method !== "answerCallbackQuery").at(-1) ?? { method: "", payload: {} };
  const buttons: any[] = payload.reply_markup?.inline_keyboard?.flat() ?? [];
  return { method, text: String(payload.text ?? payload.caption ?? ""), photo: payload.photo, buttons, data: buttons.map((button) => button.callback_data).filter(Boolean) as string[] };
}
const storesIn = (answer: { data: string[] }) => answer.data.filter((item) => item.startsWith("store:")).map((item) => item.slice(6));

describe("menu and language", () => {
  it("every button of the menu gets an answer", async () => {
    const { data } = await write("/start");
    expect(data).toEqual(["journey", "find", "promotions", "map", "about", "visit", "contact", "language", "delete"]);
    for (const button of data) {
      const answer = await tap(button);
      expect(answer.text, button).not.toBe("");
      expect(sent.some((call) => call.method === "answerCallbackQuery"), button).toBe(true);
    }
  });

  it("every command of the list that Telegram shows gets its own answer", async () => {
    switchCoupons();
    const { messages } = await import("../../src/i18n/index.js");
    const menu = (await write("/unknown")).text;
    for (const command of Object.keys(messages.uz.bot.commands)) {
      const { text } = await write(`/${command}`);
      expect(text).not.toBe("");
      if (command !== "menu") expect(text, command).not.toBe(menu);
    }
    process.env.COUPONS = "";
  });

  it("remembers the chosen language, and stores nothing except the chat, the language and the time", async () => {
    // Until a language is chosen, nothing is stored.
    expect((await write("/menu", "ru")).text).toContain("Чем вам помочь");
    expect(await BotChat.countDocuments()).toBe(0);

    await tap("language:ru");
    expect((await write("/menu")).text).toContain("Чем вам помочь");
    const records = await BotChat.collection.find().toArray();
    expect(records).toHaveLength(1);
    expect(Object.keys(records[0]!).sort()).toEqual(["_id", "chatId", "lang", "lastActiveAt"]);

    // The same tap sent twice.
    await tap("language:ru");
    expect(await BotChat.countDocuments()).toBe(1);
  });

  it("/delete and the button remove the record, and the bot speaks the language of the visitor's Telegram again", async () => {
    for (const remove of [() => write("/delete"), () => tap("delete")]) {
      await tap("language:ru");
      expect((await remove()).text).toContain("o'chirildi");
      expect(await BotChat.countDocuments()).toBe(0);
      expect((await write("/menu")).text).toContain("Sizga qanday yordam beray");
      expect(await BotChat.countDocuments()).toBe(0);
    }
  });

  it("forgets a visitor who blocked the bot, and only then", async () => {
    await tap("language:ru");
    const change = (status: string) =>
      bot.handleUpdate({ update_id: ++updateId, my_chat_member: { chat, from: from("uz"), date: 0, old_chat_member: { status: "member", user: botInfo }, new_chat_member: { status, user: botInfo } } } as any);
    await change("member");
    expect(await BotChat.countDocuments()).toBe(1);
    await change("kicked");
    expect(await BotChat.countDocuments()).toBe(0);
  });

  it("notes the last visit once a day, and MongoDB forgets a chat after 180 days", async () => {
    await tap("language:uz");
    const at = async () => (await BotChat.findOne({ chatId: CHAT }).lean())!.lastActiveAt.getTime();
    const hours = (count: number) => new Date(Date.now() - count * 3_600_000);

    const recent = hours(23);
    await BotChat.updateOne({ chatId: CHAT }, { lastActiveAt: recent });
    await write("/menu");
    expect(await at()).toBe(recent.getTime());

    await BotChat.updateOne({ chatId: CHAT }, { lastActiveAt: hours(25) });
    await write("/menu");
    expect(await at()).toBeGreaterThan(hours(1).getTime());

    const indexes = await BotChat.collection.indexes();
    expect(indexes.find((index) => index.key.lastActiveAt)?.expireAfterSeconds).toBe(15_552_000);
  });
});

describe("stores", () => {
  it("finds the same stores in the same order as the site, in every spelling", async () => {
    const app = createApp();
    for (const q of ["sharf", "şarf", "шарф", "nike", "kiyim", "обувь"]) {
      const site = (await request(app).get("/api/search").query({ q, lang: "uz" })).body.stores.map((store: { url: string }) => store.url.split("/").at(-1));
      const answer = await write(q);
      expect(site.length, q).toBeGreaterThan(0);
      expect(storesIn(answer), q).toEqual(site.slice(0, 20));
    }
  });

  it("opens the catalogue with the same search", async () => {
    const more = (await write("шарф & co")).buttons.concat((await write("шарф")).buttons).find((button) => button.web_app);
    expect(more.web_app.url).toBe(`${BASE}/uz/stores?q=%D1%88%D0%B0%D1%80%D1%84`);
  });

  it("offers the categories when nothing is found, and repeats the text safely", async () => {
    const answer = await write("<b>yoq</b> & $& {q}");
    expect(answer.text).toContain("«&lt;b&gt;yoq&lt;/b&gt; &amp; $&amp; {q}»");
    expect(answer.data.filter((item) => item.startsWith("category:"))).toHaveLength(await Category.countDocuments({ isActive: true }));
  });

  it("does not send half an emoji, which Telegram would refuse", async () => {
    expect((await write(`${"x".repeat(99)}😀`)).text.isWellFormed()).toBe(true);
  });

  it("lists every store of a category", async () => {
    const category = (await Category.findOne({ slug: "shoes" }).lean())!;
    const expected = await Store.find({ categoryId: category._id, isActive: true }).distinct("slug");
    expect((await tap("find")).data).toContain("category:shoes");
    expect(storesIn(await tap("category:shoes")).sort()).toEqual(expected.sort());
  });

  it("shows a store with its picture, floor, phone and the map on the right store", async () => {
    await tap("language:ru");
    const store = (await Store.findOne({ slug: "nike" }).lean())!;
    const answer = await tap("store:nike");
    expect(answer.method).toBe("sendPhoto");
    expect(answer.photo).toMatch(new RegExp(`^${BASE}${store.imageUrl}`));
    expect(answer.text).toContain(store.description.ru);
    expect(answer.text).toMatch(/этаж/);
    expect(answer.text.replace(/ /g, "")).toContain(store.phone);
    expect(answer.buttons[0].web_app.url).toBe(`${BASE}/ru/map?store=nike`);
  });

  it("still answers with the text when Telegram refuses the picture", async () => {
    refuse.sendPhoto = "Bad Request: wrong type of the web page content";
    const answer = await tap("store:nike");
    expect(answer.method).toBe("sendMessage");
    expect(answer.text).toContain("Nike");
  });

  it("keeps within the length of a picture's text and lets no markup in", async () => {
    const long = { uz: "<i>&".repeat(125), ru: "x" };
    for (const text of [long.uz, "😀".repeat(250)]) {
      await Store.updateOne({ slug: "nike" }, { description: { uz: text, ru: "x" }, workingHours: { uz: "<".repeat(80), ru: "x" } });
      await Promotion.updateMany({ storeId: (await Store.findOne({ slug: "nike" }).lean())!._id }, { "title.uz": "&".repeat(120) });
      const { text: answer } = await tap("store:nike");
      const shown = answer.replace(/<\/?b>/g, "");
      expect(shown).not.toContain("<");
      expect(shown.replace(/&(amp|lt|gt);/g, "x").length).toBeLessThanOrEqual(1024);
    }
    await Store.updateOne({ slug: "nike" }, { description: long, workingHours: { uz: "<".repeat(80), ru: "x" } });
    const { text } = await tap("store:nike");
    const shown = text.replace(/<\/?b>/g, "");
    expect(shown).not.toContain("<");
    expect(shown.replace(/&(amp|lt|gt);/g, "x").length).toBeLessThanOrEqual(1024);
    await seedDemo();
  });

  it("says so when a store was closed after its button was sent", async () => {
    await Store.updateOne({ slug: "nike" }, { isActive: false });
    expect((await tap("store:nike")).text).toContain("endi yo'q");
    expect(storesIn(await write("nike"))).not.toContain("nike");
    await Store.updateOne({ slug: "nike" }, { isActive: true });
  });

  it("shows a changed phone at once, the same as the site (F12)", async () => {
    await Store.updateOne({ slug: "gucci" }, { phone: "+998711112233" });
    const site = await request(createApp()).get("/uz/stores/gucci");
    expect(site.text).toContain("+998711112233");
    expect((await tap("store:gucci")).text).toContain("+998 71 111 22 33");
  });
});

describe("mall, promotions and map", () => {
  it("shows only the promotions that are active now", async () => {
    const now = new Date();
    const titles = (filter: object) => Promotion.find(filter).then((items) => items.map((item) => item.title.uz));
    const active = await titles({ isActive: true, startsAt: { $lte: now }, endsAt: { $gt: now } });
    const later = await titles({ startsAt: { $gt: now } });
    const { text } = await tap("promotions");
    expect(active.length).toBeGreaterThan(0);
    for (const title of active.slice(0, 5)) expect(text).toContain(title.replace(/&/g, "&amp;"));
    for (const title of later) expect(text).not.toContain(title);
    expect(text.length).toBeLessThanOrEqual(4096);
  });

  it("shows the address, the hours and the phone from the mall settings", async () => {
    const mall = (await MallSettings.findOne().lean())!;
    const { text } = await tap("visit");
    expect(text).toContain(mall.address.uz);
    expect(text).toContain(mall.workingHours.uz);
    expect((await tap("contact")).text.replace(/ /g, "")).toContain(mall.phone);
  });

  it("offers the mall's Telegram, unless it is this same bot", async () => {
    const links = async () => (await tap("contact")).buttons.filter((button) => button.url).map((button) => button.url);
    await MallSettings.updateOne({}, { telegramUrl: "https://t.me/Test_Bot" });
    expect(await links()).toEqual([]);
    await MallSettings.updateOne({}, { telegramUrl: "https://t.me/other" });
    expect(await links()).toEqual(["https://t.me/other"]);
  });

  it("opens the map on each floor", async () => {
    const urls = (await tap("map")).buttons.flatMap((button) => button.web_app?.url ?? []);
    expect(urls).toEqual([`${BASE}/uz/map?floor=1`, `${BASE}/uz/map?floor=2`]);
  });

  it("works before the mall details are filled in", async () => {
    await MallSettings.deleteMany();
    for (const screen of ["about", "visit", "contact"]) expect((await tap(screen)).text, screen).toContain("tez orada");
    await seedDemo();
  });
});

describe("messages in the chat", () => {
  it("a button changes its own message; after a picture or in an old message a new one is sent", async () => {
    expect((await tap("menu")).method).toBe("editMessageText");
    expect((await tap("menu", "uz", { photo: [], caption: "Nike" })).method).toBe("sendMessage");
    refuse.editMessageText = "Bad Request: message can't be edited";
    expect((await tap("menu")).method).toBe("sendMessage");
    refuse.editMessageText = "Bad Request: message is not modified";
    expect((await tap("menu")).method).toBe("editMessageText");
  });

  it("asks for a text when it gets a picture, and ignores a button that it never made", async () => {
    await bot.handleUpdate({ update_id: ++updateId, message: { message_id: 1, date: 0, chat, from: from("uz"), photo: [] } } as any);
    expect(said().text).toContain("faqat matnni");
    for (const data of ["store:../../admin", "language:xx", "category:$ne"]) expect((await tap(data)).method, data).toBe("");
  });

  it("stops answering a chat that sends too much, and says so once", async () => {
    let notices = 0;
    for (let n = 0; n < 45; n++) if ((await write("nike")).text.includes("juda ko'p")) notices++;
    expect(notices).toBe(1);
    expect(sent).toEqual([]);
  }, 20_000);

  it("writes neither the text nor the visitor into the log when something fails", async () => {
    const lines: unknown[][] = [];
    const original = console.error;
    console.error = (...line: unknown[]) => void lines.push(line);
    refuse.sendMessage = "Forbidden: bot was blocked by the user";
    try {
      await write("maxfiy matn");
    } finally {
      console.error = original;
    }
    expect(lines).toEqual([["Bot handler failed:", "GrammyError"]]);
  });
});

describe("Shopping Journey", () => {
  // Telegram gives the bot its own message back: the text without marks, and the links in it as "entities".
  const back = (text: string) => ({
    text: text.replace(/<[^>]+>/g, ""),
    entities: [...text.matchAll(/<a href="([^"]+)">/g)].map(([, url]) => ({ type: "text_link", offset: 0, length: 1, url })),
  });
  let last: ReturnType<typeof said>;
  const press = async (data: string) => (last = await tap(data, "uz", back(last.text)));
  const start = async () => {
    last = await write("/start");
    return press("journey");
  };
  const route = () => last.buttons.find((button) => button.web_app)?.web_app.url;
  // The visitor's reply to the question of the bot.
  async function reply(text: string, question: string, author = botInfo) {
    sent.length = 0;
    await bot.handleUpdate({ update_id: ++updateId, message: { message_id: 5, date: 0, chat, from: from("uz"), text, reply_to_message: { message_id: 4, date: 0, chat, from: author, ...back(question) } } } as any);
    return (last = said());
  }

  it("chooses stores by category, takes one away and opens the way in the Mini App", async () => {
    await start();
    expect(route()).toBeUndefined();
    await press("trip-category:women");
    await press("trip-here:gucci");
    // It stays in the category, with a mark at the store.
    expect(last.buttons.find((button) => button.callback_data === "trip-here:gucci").text).toBe("✓ Gucci");
    await press("trip-here:prada");
    await press("trip");
    await press("trip-category:kids");
    await press("trip-here:lego");
    expect(route()).toBe(`${BASE}/uz/journey?stores=gucci,prada,lego`);

    await press("trip");
    expect(last.text).toContain("• Prada");
    await press("trip-list:prada");
    expect(last.text).not.toContain("Prada");
    expect(route()).toBe(`${BASE}/uz/journey?stores=gucci,lego`);
    expect((await request(createApp()).get(route().replace(BASE, ""))).text).toContain('class="journey-next"');
  });

  it("adds a store found by its name, and the choice is not lost on the way", async () => {
    await start();
    await press("trip-category:women");
    await press("trip-here:gucci");
    const question = await press("trip-find");
    expect(sent.at(-1)!.payload.reply_markup).toMatchObject({ force_reply: true });
    const found = await reply("найк", question.text);
    expect(found.data).toContain("trip-list:nike");
    await press("trip-list:nike");
    expect(route()).toBe(`${BASE}/uz/journey?stores=gucci,nike`);

    process.env.SMART_SEARCH = "on";
    const guessed = await reply("nkie", question.text);
    expect(guessed.text).toContain("Balki siz <b>Nike</b> demoqchidirsiz?\n«Nike» bo'yicha topildi");
    expect(guessed.data).toContain("trip-list:nike");
    delete process.env.SMART_SEARCH;

    expect((await reply("<b>yoq", question.text)).text).toContain("«&lt;b&gt;yoq»");
    expect(last.data).toContain("trip");
  });

  it("leaves the ordinary search as it was", async () => {
    expect(storesIn(await write("nike"))).toContain("nike");
    // A reply to another message, or to a message of somebody else, is an ordinary search too.
    expect(storesIn(await reply("nike", "Menyu"))).toContain("nike");
    expect(storesIn(await reply("nike", `<a href="${BASE}/uz/journey?stores=gucci">x</a>`, { ...botInfo, id: 99 }))).toContain("nike");
  });

  it("takes no more than eight stores and says so", async () => {
    const all = (await Store.find({ isActive: true }).lean()).map(({ slug }) => slug);
    await start();
    for (const slug of all.slice(0, 9)) await press(`trip-list:${slug}`);
    expect(route().split(",")).toHaveLength(8);
    expect(last.text).toContain("8 tadan ortiq");
    await press(`trip-list:${all[0]}`);
    expect(route().split(",")).toHaveLength(7);
  });

  it("drops a store that the admin has hidden, and trusts no other link", async () => {
    await start();
    await press("trip-category:women");
    await press("trip-here:gucci");
    await press("trip-here:prada");
    await Store.updateOne({ slug: "prada" }, { isActive: false });
    await press("trip");
    expect(route()).toBe(`${BASE}/uz/journey?stores=gucci`);
    expect((await press("trip-category:women")).data).not.toContain("trip-here:prada");
    await Store.updateOne({ slug: "prada" }, { isActive: true });

    for (const url of ["https://evil.example/uz/journey?stores=gucci", "nonsense", `${BASE}/uz/journey?stores=$ne,../x`]) {
      last = await tap("trip", "uz", { text: "x", entities: [{ type: "text_link", offset: 0, length: 1, url }] });
      expect(route(), url).toBeUndefined();
    }
  });

  it("keeps nothing about the visitor in the database", async () => {
    await start();
    await press("trip-category:women");
    await press("trip-here:gucci");
    expect(await BotChat.countDocuments()).toBe(0);
  });

  it("the main step of a screen is green, and there is only one", async () => {
    const green = async (data: string) => (await tap(data)).buttons.filter((button) => button.style === "success").map((button) => button.web_app.url);
    expect(await green("menu")).toEqual([`${BASE}/uz`]);
    expect(await green("store:gucci")).toEqual([`${BASE}/uz/map?store=gucci`]);
  });

  it("every button fits into what Telegram allows, in both languages", async () => {
    const { screens } = await import("../../src/bot/screens.js");
    const { listCategories } = await import("../../src/services/mallService.js");
    const { searchStores } = await import("../../src/services/searchService.js");
    for (const lang of ["uz", "ru"] as const) {
      const stores = (await searchStores({ q: "", lang })).slice(0, 8);
      const { text, keyboard } = screens(lang, BASE).journey(stores, await listCategories());
      expect(text.length).toBeLessThan(4096);
      expect(keyboard.inline_keyboard.every((row) => row.length > 0)).toBe(true);
    }
    expect(Buffer.byteLength(`trip-category:${"x".repeat(50)}`)).toBeLessThanOrEqual(64);
  });
});

describe("Smart Search in the bot", () => {
  beforeEach(() => void (process.env.SMART_SEARCH = "on"));
  afterEach(() => void delete process.env.SMART_SEARCH);

  it("shows the stores of the corrected word", async () => {
    const { text, data, buttons } = await write("krasovka");
    expect(text).toBe("Balki siz <b>krossovka</b> demoqchidirsiz?\nTopildi: 2");
    expect(data).toEqual(["hint:adidas", "hint:nike", "menu"]);
    expect(buttons.find((button) => button.web_app).web_app.url).toBe(`${BASE}/uz/stores?q=krossovka`);
    expect((await tap("hint:nike")).text).toContain("Nike");
    expect((await write("красовка", "ru")).text).toContain("Возможно, вы имели в виду <b>кроссовки</b>?");
  });

  it("only asks when it is not sure", async () => {
    const { text, data } = await write("nkie");
    expect(text).toBe("Aniq mos do'kon topilmadi. Balki siz <b>Nike</b> demoqchidirsiz?");
    expect(data).toEqual(["hint:nike", "menu"]);
  });

  it("leaves right words and unknown ones as they were", async () => {
    expect(storesIn(await write("krossovka"))).toEqual(["adidas", "nike"]);
    expect((await write("noutbuk")).text).toContain("«noutbuk» bo'yicha do'kon topilmadi");
    delete process.env.SMART_SEARCH;
    expect((await write("krasovka")).text).toContain("«krasovka» bo'yicha do'kon topilmadi");
  });

  it("counts the help and its use, not the text", async () => {
    process.env.STATS = "on";
    await StatDay.deleteMany();
    await write("krasovka");
    await write("nkie");
    await tap("hint:nike");
    await vi.waitFor(async () =>
      expect((await StatDay.findOne().lean())?.n).toEqual({ botAnswers: 3, searches: 2, searchesFixed: 1, searchesAsked: 1, searchesEmpty: 1, storeOpens: 1, hintsUsed: 1 }),
    );
    expect(JSON.stringify(await StatDay.find().lean())).not.toMatch(/krasovka|nkie/);
    delete process.env.STATS;
  });
});

describe("counting the answers", () => {
  beforeEach(async () => {
    process.env.STATS = "on";
    await StatDay.deleteMany();
  });
  afterEach(() => void delete process.env.STATS);

  const counted = async () => ((await StatDay.findOne().lean())?.bot ?? {}) as Record<string, number>;
  // The counting goes on after the answer, so a moment has to pass.
  const settled = (expected: object) => vi.waitFor(async () => expect(await counted()).toEqual(expected));

  it("counts commands, buttons and searches, never the text or the chat", async () => {
    await write("/start");
    const { slug, name } = (await Store.findOne({ isActive: true }).lean())!;
    await tap(`store:${slug}`);
    await write(name.uz);
    await write("telefonim 90 123 45 67");
    await settled({ start: 1, store: 1, search: 2 });
    const [day] = await StatDay.find().lean();
    expect(day).toMatchObject({ _id: expect.stringMatching(/\|bot\|uz\|none$/), n: { botAnswers: 4, searches: 2, searchesEmpty: 1, storeOpens: 1 }, stores: { [slug]: { opens: 1, searches: 1 } } });
    const everything = JSON.stringify([day, await StatReceipt.find().lean()]);
    for (const secret of ["telefonim", "secret_name", "Ism"]) expect(everything).not.toContain(secret);
  });

  it("does not count promotions as seen again when the same button changes nothing", async () => {
    await tap("promotions");
    refuse.editMessageText = "Bad Request: message is not modified";
    await tap("promotions");
    await settled({ promotions: 2 });
    const [day] = await StatDay.find().lean<{ promotions: Record<string, object> }[]>();
    expect(Object.values(day!.promotions).length).toBeGreaterThan(0);
    for (const numbers of Object.values(day!.promotions)) expect(numbers).toEqual({ seen: 1 });
  });

  it("counts an update that Telegram sent twice only once", async () => {
    await write("/start");
    updateId--;
    await write("/start");
    await write("/help");
    await settled({ start: 1, help: 1 });
  });

  it("does not count who refused; after /delete the chat is unknown again", async () => {
    await saveChatStats(CHAT, false, "uz");
    // Choosing a language keeps the refusal.
    await tap("language:ru");
    await write("/start");
    expect((await BotChat.findOne({ chatId: CHAT }).lean())).toMatchObject({ lang: "ru", noStats: true });
    await write("/delete");
    expect(await BotChat.countDocuments()).toBe(0);
    await write("/map");
    await settled({ map: 1 });
    await saveChatStats(CHAT, false, "uz");
    await saveChatStats(CHAT, true, "uz");
    expect(Object.keys((await BotChat.collection.findOne({ chatId: CHAT }))!).sort()).toEqual(["_id", "chatId", "lang", "lastActiveAt"]);
  });

  it("the visitor refuses and joins again with a button under /help", async () => {
    const help = await write("/help");
    expect(help.data).toContain("stats:off");
    await settled({ help: 1 });
    const refused = await tap("stats:off");
    expect(refused.data).toContain("stats:on");
    expect(refused.text).toContain("qo'shilmaydi");
    expect(await BotChat.findOne({ chatId: CHAT }).lean()).toMatchObject({ lang: "uz", noStats: true });
    await write("/map");
    expect((await write("/help")).data).toContain("stats:on");
    expect((await tap("stats:on")).data).toContain("stats:off");
    await write("/map");
    await settled({ help: 1, map: 1 });
    // Who is forgotten hears that the refusal is forgotten too.
    expect((await write("/delete")).text).toContain("/help orqali rad etish");
  });

  it("while the statistics are off, nothing about them is said", async () => {
    process.env.STATS = "";
    expect((await write("/help")).data).not.toContain("stats:off");
    expect((await write("/delete")).text).not.toContain("tatistika");
    process.env.STATS = "on";
  });

  it("the visitor gets the answer although the counting fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = vi.spyOn(StatReceipt.collection, "insertOne").mockRejectedValue(new Error("mongodb://name:password@host"));
    expect((await write("/start")).text).not.toBe("");
    await vi.waitFor(() => expect(log).toHaveBeenCalledWith("Counting a bot answer failed:", "Error"));
    broken.mockRestore();
    log.mockRestore();
  });
});
