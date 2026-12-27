import type { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import { addDays, tashkentDay } from "../../src/lib/tashkentTime.js";
import { StatDay } from "../../src/models/index.js";
import { loggedIn, prepareAdmin } from "../helpers/admin.js";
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
  app = createApp();
  admin = await loggedIn(app);
});
afterAll(async () => {
  delete process.env.STATS;
  await stop();
});
beforeEach(async () => void (await StatDay.deleteMany()));

const today = tashkentDay(new Date());
const save = (ago: number, n: object, more: { channel?: "site" | "miniapp" | "bot"; [group: string]: unknown } = {}) => {
  const { channel = "site", ...groups } = more;
  const day = addDays(today, -ago);
  return StatDay.create({ _id: `${day}|${channel}|uz|phone`, day, channel, lang: "uz", device: channel === "bot" ? "none" : "phone", expiresAt: new Date(Date.now() + 1e9), n, ...groups });
};
const open = async (query = "") => {
  const answer = await admin.get(`/admin/analytics${query}`);
  expect(answer.status).toBe(200);
  return answer.text;
};
// What stands in the big figures: { Tashriflar: "15" }
const figures = (html: string) => Object.fromEntries([...html.matchAll(/figure-name">([^<]+)<\/span>\s*<strong>([^<]+)/g)].map(([, name, number]) => [name!.replace(/&#x27;/g, "'"), number]));

describe("the statistics page", () => {
  it("is closed without a login", async () => {
    await save(0, { visits: 77777 });
    const answer = await request(app).get("/admin/analytics");
    expect(answer.status).toBe(302);
    expect(answer.text).not.toContain("77777");
    expect((await request(app).post("/admin/analytics/browser").set("Origin", "https://mall.example").type("form").send({ count: "no" })).status).toBe(401);
  });

  it("says that there is nothing yet, and shows no numbers", async () => {
    const html = await open();
    expect(html).toContain("Hali ma'lumot yo'q");
    expect(figures(html)).toEqual({});
    await save(1, { visits: 1 });
    expect(await open("?period=today")).toContain("Bu davrda ma'lumot yo'q");
  });

  it("shows the sums, the names of the stores and what they are compared with", async () => {
    for (let ago = 0; ago < 16; ago++) await save(ago, { visits: ago > 6 ? 10 : 20, searches: 4, searchesEmpty: 1 }, { stores: { gucci: { opens: 3, routes: 2 }, "closed-shop": { opens: 1 } } });
    const html = await open("?period=dates&from=" + addDays(today, -7) + "&to=" + addDays(today, -1));
    // 6 days of 20 and one of 10, after 7 days of 10.
    expect(figures(html)).toMatchObject({ Tashriflar: "130", Qidiruvlar: "28", "Do'kon ochishlar": "0" });
    expect(html).toContain("86%</b> oldingi 7 kundan ko");
    expect(html).toContain("<p class=\"big\">25%</p>");
    expect(html).toContain('<th scope="row">Gucci</th>');
    expect(html).toContain('<th scope="row">closed-shop</th>');
    // The rules of the panel allow no styles inside the page.
    expect(html).not.toContain("style=");
    expect(html).not.toContain("NaN");
  });

  it("gives no percentage for a handful of events, and none when the time before was not counted", async () => {
    for (let ago = 1; ago < 5; ago++) await save(ago, { visits: ago === 1 ? 6 : 3 });
    const yesterday = addDays(today, -1);
    const html = await open(`?period=dates&from=${yesterday}&to=${yesterday}`);
    expect(html).toContain("oldingi kun: 3 ta");
    expect(html).not.toMatch(/\d%<\/b> oldingi/);
    const week = await open();
    expect(week).toContain("shuning uchun solishtirish");
    expect(week).toContain("kunidan yig");
  });

  it("a day when nobody was counting is not a zero", async () => {
    for (const ago of [1, 2, 4, 5]) await save(ago, { visits: 30 });
    const html = (await open(`?period=dates&from=${addDays(today, -4)}&to=${addDays(today, -1)}`)).split("Tashriflar, kunma-kun").at(-1)!;
    expect(html).toContain("<td>–</td>");
    expect(html).not.toContain("<td>0</td></tr>");
  });

  it("just after midnight it does not say that yesterday was not counted", async () => {
    for (let ago = 0; ago < 20; ago++) await save(ago, { visits: 30 }, { h: { 0: { visits: 2 } } });
    // Only the clock of the page: the login of the test stays good.
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(`${today}T00:20:00+05:00`) });
    try {
      const day = await open("?period=today");
      expect(day).toContain("01:00 dan keyin");
      expect(day).not.toContain("hisoblanmagan");
      expect(await open()).toContain("Bugun endi boshlandi");
    } finally {
      vi.useRealTimers();
    }
  });

  it("the page views by the hour, day, week and month", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(`${today}T14:20:00+05:00`) });
    try {
      await save(40, { views: 5 });
      await save(0, { botAnswers: 3 }, { channel: "bot" });
      await save(1, { views: 7 }, { h: { 9: { views: 7 } } });
      await save(0, { views: 1234 }, { h: { 9: { views: 1200 }, 14: { views: 34 } } });
      const chart = async (query = "") => (await open(query)).split('id="views"')[1]!.split("</section>")[0]!.replaceAll("&#x27;", "'");
      const hours = await chart("?period=30&channel=site");
      expect(hours).toContain("Sahifa ko'rishlar, soatma-soat");
      expect(hours).toContain(`09:00–10:00: ${new Intl.NumberFormat("ru").format(1200)}\n`);
      expect(hours).toContain("14:00–15:00: 34");
      expect(hours).toContain("15:00–16:00: hali kelmagan");
      expect(hours.replaceAll("&amp;", "&").replaceAll("&#x3D;", "=")).toContain('href="/admin/analytics?period=30&channel=site&by=week#views"');
      const days = await chart("?by=day");
      expect(days).toContain("kunma-kun");
      expect(days).toContain("<td>7</td>");
      // Nobody was counting two days ago.
      expect(days).toContain("<td>–</td>");
      expect(await chart("?by=week")).toContain("haftama-hafta");
      expect(await chart("?by=month")).toContain("birinchi oy to'liq emas");
      expect(await chart("?by=constructor")).toContain("soatma-soat");
      expect(await chart("?channel=bot&by=day")).toContain("Bot javoblari, kunma-kun");
    } finally {
      vi.useRealTimers();
    }
  });

  it("the bot has its own figures", async () => {
    await save(0, { botAnswers: 9, searches: 2 }, { channel: "bot", bot: { start: 5, search: 2, "<b>": 1 } });
    await save(0, { visits: 4 });
    const html = await open("?period=today&channel=bot");
    expect(figures(html)).toEqual({ "Bot javoblari": "9", Qidiruvlar: "2", "Do'kon ochishlar": "0" });
    expect(html).toContain("Botni boshlash");
    expect(html).not.toContain("<b></th>");
    expect(figures(await open("?period=today&channel=miniapp"))).toEqual({});
  });

  it("answers wrong days with a sentence, not with an error", async () => {
    await save(0, { visits: 1 });
    for (const [query, words] of [
      [`from=${today}&to=${addDays(today, -1)}`, "tugash sanasidan keyin"],
      [`from=${today}&to=${addDays(today, 1)}`, "Kelajakdagi"],
      [`from=2020-01-01&to=${today}`, "400 kunni"],
      ["from=2027-02-30&to=x", "Ikkala sanani"],
      ["from[$gt]=1&to[]=2&channel[$ne]=x", "Tashriflar"],
    ]) expect(await open(`?period=dates&${query}`), query).toContain(words);
    expect(await open("?period=dates")).not.toContain('role="alert"');
    expect(await open("?period=nonsense&channel=nonsense")).toContain("Tashriflar");
  });

  it("takes this browser out of the count and back", async () => {
    const out = await admin.post("/admin/analytics/browser", { count: "no" });
    expect([out.status, out.headers.location]).toEqual([303, "/admin/analytics"]);
    expect(String(out.headers["set-cookie"])).toMatch(/^mm_nostats=1; .*Path=\/;/);
    const after = await request(app).get("/admin/analytics").set("Cookie", `${admin.cookie}; mm_nostats=1`);
    expect(after.text).toContain("Bu brauzer hisoblanmaydi");
    expect(String((await admin.post("/admin/analytics/browser", { count: "yes" })).headers["set-cookie"])).toContain("mm_nostats=;");
    expect((await admin.post("/admin/analytics/browser", { count: "no", csrf: "wrong" })).status).toBe(403);
  });

  it("says when the counting is switched off", async () => {
    expect(await open()).not.toContain("Hisoblash o'chirilgan");
    process.env.STATS = "";
    expect(await open()).toContain("Hisoblash o'chirilgan");
    expect((await request(createApp()).get("/uz/help")).text).not.toContain('id="count-me"');
    process.env.STATS = "on";
    expect((await request(app).get("/ru/help")).text).toContain('id="count-me" hidden');
  });
});

describe("the other pages of the statistics", () => {
  const pages = ["/audience", "/stores", "/stores/gucci", "/map", "/journeys"];
  // The rows of a list with bars: "Dior, Gucci 7"
  const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ");

  it("are closed without a login, and say when there is nothing", async () => {
    for (const page of pages) {
      expect((await request(app).get(`/admin/analytics${page}`)).status, page).toBe(302);
      const html = await open(page);
      expect(html, page).toContain("Hali ma'lumot yo'q");
      expect(html, page).not.toContain("<strong>0");
    }
  });

  it("keep the chosen days and channel from page to page", async () => {
    await save(0, { visits: 1 });
    const html = (await open("/audience?period=30&channel=site")).replaceAll("&amp;", "&").replaceAll("&#x3D;", "=");
    expect(html).toContain('href="/admin/analytics/journeys?period=30&channel=site"');
    expect(html).toContain('href="/admin/analytics/audience?period=7&channel=site"');
    expect(html).toMatch(/audience\?period=30&channel=site" aria-current="page"/);
  });

  it("no page divides by nothing or breaks the rules for styles", async () => {
    await save(0, { views: 1 });
    await save(0, { botAnswers: 1 }, { channel: "bot" });
    for (const page of pages) for (const channel of ["", "site", "miniapp", "bot"]) {
      const html = await open(`${page}?channel=${channel}`);
      expect(html, page + channel).not.toMatch(/NaN|Infinity|undefined|style=/);
    }
  });

  it("the audience: visits, languages, devices, answers and wishes", async () => {
    await save(0, { visits: 40, visitsAgain: 10, questions: 12, questionsAnswered: 6, questionsSkipped: 2 }, { aims: { gifts: 4, shopping: 2 }, categories: { cosmetics: { wishes: 3 } } });
    const text = words(await open("/audience"));
    expect(text).toContain("Birinchi 75% (30)");
    expect(text).toContain("Takroriy 25% (10)");
    expect(text).toContain("O'zbekcha 100% (40)");
    expect(text).toContain("Telefon 40 100%");
    expect(text).toMatch(/Sovg'a topish 4 67% .*Xarid qilish 2 33%/);
    expect(text).toContain("Kosmetika 3 50%");
    expect(text).toContain("12 marta ko'rsatildi Javob berdi 75% (6) O'tkazib yubordi 25% (2)");
    await save(0, { botAnswers: 5 }, { channel: "bot" });
    const bot = words(await open("/audience?channel=bot"));
    expect(bot).toContain("O'zbekcha 100% (5)");
    expect(bot).not.toContain("Birinchi va takroriy");
  });

  it("the stores: searched, sorted, with those that nobody opened", async () => {
    await save(0, { searches: 10, searchesEmpty: 1 }, { stores: { gucci: { opens: 3, routes: 9 }, dior: { opens: 8, searches: 2 }, "closed-shop": { opens: 1 } }, categories: { cosmetics: { searches: 5 } } });
    const list = (html: string) => [...html.matchAll(/class="name"><a[^>]*>([^<]+)/g)].map(([, name]) => name);
    const html = await open("/stores");
    expect(list(html).slice(0, 3)).toEqual(["Dior", "Gucci", "closed-shop"]);
    expect(list(html)).toHaveLength(25);
    expect(words(html)).toContain("Natija bor 90% (9) Natijasiz 10% (1)");
    expect(words(html)).toContain("Kosmetika 5");
    // The openings of a deleted store have no floor any more.
    expect(words(html)).toContain("O'chirilgan do'konlar 1");
    expect(list(await open("/stores?sort=-routes"))[0]).toBe("Gucci");
    expect(list(await open("/stores?sort=name"))[0]).toBe("Adidas");
    expect(list(await open("/stores?q=GUC"))).toEqual(["Gucci"]);
    // Another time keeps the search; a heading that was pressed twice stands in the list too.
    expect((await open("/stores?q=guc&sort=-routes")).replaceAll("&amp;", "&").replaceAll("&#x3D;", "=")).toContain('/stores?period=30&q=guc&sort=-routes"');
    expect(await open("/stores?sort=opens")).toMatch(/<option value="opens" selected>/);
    const wrong = await open("/stores?q=%3Cscript%3Ex&sort=constructor");
    expect(wrong).toContain("Bunday do'kon topilmadi");
    expect(wrong).not.toContain("<script>x");
  });

  it("the help of Smart Search, only when there was any", async () => {
    await save(0, { searches: 10, searchesEmpty: 2 });
    expect(words(await open("/stores"))).not.toContain("Imlo tuzatib");
    await save(1, { searches: 10, searchesFixed: 3, searchesAsked: 1, hintsUsed: 2 });
    expect(words(await open("/stores"))).toContain("Imlo tuzatib ko'rsatildi 3 «Balki siz…» deb so'raldi 1 Taklifdan foydalanildi 2 (50%)");
  });

  it("one store: its numbers, its days and its companions", async () => {
    await save(0, { visits: 1 }, { stores: { gucci: { opens: 3, searches: 1, routes: 2, contacts: 4, journeys: 5 }, dior: { opens: 9 }, "closed-shop": { opens: 1 } }, pairs: { "dior+gucci": 7, "dior+lego": 2 } });
    const html = await open("/stores/gucci");
    expect(figures(html)).toEqual({ Ochilgan: "3", Qidirilgan: "1", Marshrut: "2", "Aloqa bosishlar": "4", "Journey'ga qo'shilgan": "5" });
    expect(words(html)).toContain("2-o'rin");
    expect(words(html)).toContain("Dior 7");
    expect(words(html)).not.toContain("LEGO");
    expect(await open("/stores/closed-shop")).toContain("closed-shop");
    // Deleted, and not opened in just these days.
    await save(3, { visits: 1 }, { stores: { "old-shop": { opens: 1 }, lego: { opens: 1 }, dior: { opens: 1 } } });
    expect(figures(await open("/stores/old-shop?period=today"))).toMatchObject({ Ochilgan: "0" });
    expect(words(await open(`/stores/lego?period=dates&from=${addDays(today, -3)}&to=${addDays(today, -3)}`))).toContain("orasida 1-o'rin");
    for (const slug of ["nobody", "constructor", "%24where", "a.b"]) expect((await admin.get(`/admin/analytics/stores/${slug}`)).status, slug).toBe(404);
  });

  it("the map: a colour for each store by its ways and journeys, on both floors by the same measure", async () => {
    await save(0, { visits: 1 }, { stores: { dior: { opens: 118, routes: 41, journeys: 19, contacts: 12 }, gucci: { routes: 31 }, chicco: { routes: 8 }, nike: { routes: 20 }, "closed-shop": { routes: 900 } } });
    const levels = (html: string) => Object.fromEntries([...html.split('class="heat phone"')[0]!.matchAll(/aria-label="([^":]+): ([^"]+) ta tanlov, [^"]+"[^>]*>\s*<rect class="heat-(\d)"/g)].map(([, name, count, level]) => [name!.replace("&#x27;", "'"), `${count} ${level}`]));
    const first = await open("/map");
    // The numbers of a deleted store do not change the colours of the others.
    expect(levels(first)).toMatchObject({ Dior: "60 4", Gucci: "31 3", Chicco: "8 1", Prada: "0 0" });
    expect(Object.keys(levels(first))).toHaveLength(12);
    expect(words(first)).toContain("Jami tanlov 60 Marshrut 41 Journey'ga qo'shilgan 19 Kartochka ochilgan 118 Aloqa bosilgan 12");
    expect(first).not.toContain("Hozircha tanlovlar kam");

    const second = await open("/map?floor=2");
    expect(levels(second)).toMatchObject({ Nike: "20 2" });
    expect(levels(second)).not.toHaveProperty("Dior");

    // A chosen store stays when other days are chosen. One of the other floor, or an invented one, gives the first of this floor.
    const gucci = (await open("/map?floor=1&store=gucci")).replaceAll("&amp;", "&").replaceAll("&#x3D;", "=");
    expect(gucci).toContain("<h2>Gucci</h2>");
    expect(gucci).toContain('/map?period=30&floor=1&store=gucci"');
    for (const query of ["floor=1&store=nike", "floor=9&store=%3Cb%3E", "floor[$gt]=1&store=constructor"]) expect(await open(`/map?${query}`), query).toContain("<h2>Dior</h2>");
  });

  it("the map says when the colours mean little or nothing", async () => {
    await save(0, { visits: 1 });
    expect(await open("/map")).toContain("hech bir do'kon xaritada");
    await save(1, { visits: 1 }, { stores: { dior: { routes: 1 } } });
    expect(await open("/map")).toContain("Hozircha tanlovlar kam");
    await save(0, { botAnswers: 1 }, { channel: "bot" });
    expect(await open("/map?channel=bot")).toContain("Botda xarita yo'q");
  });

  it("the journeys: how many, how long, which stores", async () => {
    await save(0, { journeys: 4, journeysDone: 2, journeysStopped: 1, journeysTwoFloors: 1, journeysSuggested: 1 }, { stores: { gucci: { journeys: 4 }, dior: { journeys: 6 } }, pairs: { "dior+gucci": 3 }, sets: { "dior+gucci+lego": 2 } });
    const html = await open("/journeys");
    expect(figures(html)).toMatchObject({ Boshlangan: "4", "Oxirigacha yurilgan": "2", "Erta yakunlangan": "1", "O'rtacha do'konlar soni": "2,5" });
    expect(words(html)).toContain("nisbatan 50%");
    expect(words(html)).toContain("Bir qavatda 75% (3)");
    expect(words(html)).toContain("Dior, Gucci 3");
    expect(words(html)).toContain("Dior, Gucci, LEGO 2");
    expect(await open("/journeys?channel=bot")).toContain("Botda Journey alohida sanalmaydi");
  });
});
