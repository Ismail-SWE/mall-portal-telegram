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
    const html = await open(`?period=dates&from=${addDays(today, -4)}&to=${addDays(today, -1)}`);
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
