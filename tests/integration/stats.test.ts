import { randomUUID } from "node:crypto";
import type { Express } from "express";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import * as models from "../../src/models/index.js";
import { readStats, readSteps, type Step } from "../../src/services/statsReport.js";
import { countEvents, MOST_SETS, type Source } from "../../src/services/statsService.js";
import { startTestDb } from "../helpers/db.js";

const { StatDay, StatReceipt, Store } = models;
const phone: Source = { channel: "site", lang: "uz", device: "phone" };
let stop: () => Promise<void>;
let app: Express;
let slug: string;

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
  await seedDemo();
  // Counting is still off: nothing new in the database.
  expect((await mongoose.connection.db!.listCollections().toArray()).filter(({ name }) => name.startsWith("stat"))).toEqual([]);
  slug = (await Store.findOne({ isActive: true }).lean())!.slug;
  process.env.STATS = "on";
  app = createApp();
});
afterAll(async () => {
  delete process.env.STATS;
  await stop();
});
beforeEach(async () => {
  await StatDay.deleteMany();
  await StatReceipt.deleteMany();
});

// The service as a server that has just started, on the same models and connection.
async function freshService() {
  vi.doMock("../../src/models/index.js", () => models);
  vi.doMock("../../src/db.js", () => ({ requireDb: async () => {} }));
  try {
    return await import("../../src/services/statsService.js");
  } finally {
    vi.doUnmock("../../src/models/index.js");
    vi.doUnmock("../../src/db.js");
  }
}

const parcel = (events: object[] = [{ type: "view", page: "home" }], more: object = {}) => ({ id: randomUUID(), channel: "site", lang: "uz", device: "phone", events, ...more });
const post = (body: object | string, headers: Record<string, string> = {}, path = "/api/stats") =>
  request(app).post(path).set({ Host: "mall.example", Origin: "https://mall.example", "Content-Type": "application/json", ...headers }).send(body);
const total = async () => (await StatDay.find().lean()).reduce((sum, day) => sum + ((day.n as any)?.views ?? 0), 0);

describe("counting", () => {
  it("counts each parcel once, also when many arrive together and each three times", async () => {
    const ids = Array.from({ length: 30 }, () => randomUUID());
    // A day without a record yet: all of them want to make it.
    const answers = await Promise.all([...ids, ...ids, ...ids].map((id) => countEvents(id, phone, [{ type: "view", page: "home" }])));
    expect(answers.filter(Boolean)).toHaveLength(30);
    expect(await total()).toBe(30);
    expect(await StatDay.countDocuments()).toBe(1);
  });

  it("goes on after the indexes could not be made once", async () => {
    vi.resetModules();
    const { countEvents: fresh } = await freshService();
    const spy = vi.spyOn(StatDay, "createIndexes").mockRejectedValueOnce(new Error("no answer"));
    await expect(fresh("first", phone, [{ type: "view", page: "home" }])).rejects.toThrow("no answer");
    expect(await fresh("first", phone, [{ type: "view", page: "home" }])).toBe(true);
    spy.mockRestore();
  });

  it("a parcel that failed halfway can be sent again", async () => {
    const spy = vi.spyOn(StatDay.collection, "updateOne").mockRejectedValueOnce(new Error("the connection broke"));
    await expect(countEvents("one", phone, [{ type: "view", page: "home" }])).rejects.toThrow("broke");
    spy.mockRestore();
    expect(await StatReceipt.countDocuments()).toBe(0);
    expect(await countEvents("one", phone, [{ type: "view", page: "home" }])).toBe(true);
    expect(await total()).toBe(1);
  });

  it("uses the Tashkent day and hour, and MongoDB deletes the records by itself", async () => {
    await countEvents("late", phone, [{ type: "view", page: "home" }], new Date("2027-01-04T19:30:00Z"));
    const [day] = await StatDay.find().lean();
    expect(day).toMatchObject({ _id: "2027-01-05|site|uz|phone", h: { 0: { views: 1 } } });
    expect(day!.expiresAt.toISOString().slice(0, 7)).toBe("2028-02");
    expect((await StatDay.collection.indexes()).find(({ key }) => key.expiresAt)?.expireAfterSeconds).toBe(0);
    expect((await StatReceipt.collection.indexes()).find(({ key }) => key.at)?.expireAfterSeconds).toBe(172800);
  });
});

describe("POST /api/stats", () => {
  it("keeps only sums: no address, no program name, no number of the visitor", async () => {
    const sent = parcel([{ type: "view", page: "store", store: slug }]);
    expect((await post(sent, { "User-Agent": "Secret Browser", "X-Forwarded-For": "203.0.113.9" })).status).toBe(204);
    const everything = JSON.stringify([await StatDay.find().lean(), await StatReceipt.find().lean()]);
    expect(everything).toContain(slug);
    for (const secret of ["Secret", "203.0.113.9", "127.0.0.1"]) expect(everything).not.toContain(secret);
    expect(Object.keys((await StatReceipt.findOne().lean())!).sort()).toEqual(["_id", "at"]);
    // The same parcel again.
    expect((await post(sent)).status).toBe(204);
    expect(await total()).toBe(1);
  });

  it("refuses other sites, wrong and too large parcels, and shows nothing", async () => {
    expect((await post(parcel(), { Origin: "https://other.example" })).status).toBe(403);
    expect((await post(parcel(), { Origin: "null" })).status).toBe(403);
    expect((await request(app).post("/api/stats").set("Host", "mall.example").send(parcel())).status).toBe(403);
    expect((await post(parcel([{ type: "search", found: true, q: "text" }]))).status).toBe(400);
    expect((await post("{")).status).toBe(400);
    // What another site could send without asking the browser first.
    expect((await post(JSON.stringify(parcel()), { "Content-Type": "text/plain" })).status).toBe(400);
    expect((await post(JSON.stringify({ ...parcel(), fill: "x".repeat(20_000) }))).status).toBe(413);
    expect((await request(app).get("/api/stats")).status).toBe(404);
    expect(await total()).toBe(0);
  });

  it("does not count who refused, nor robots; the choice can be taken back", async () => {
    const no = await post({ count: false }, {}, "/api/stats/choice");
    const cookie = String(no.headers["set-cookie"]);
    expect(cookie).toMatch(/^mm_nostats=1; Max-Age=34560000; Path=\/;.*SameSite=Lax/);
    expect((await post(parcel(), { Cookie: "a=1; mm_nostats=1" })).status).toBe(204);
    expect((await post(parcel(), { "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1)" })).status).toBe(204);
    expect(await total()).toBe(0);
    expect(String((await post({ count: true }, {}, "/api/stats/choice")).headers["set-cookie"])).toMatch(/^mm_nostats=; .*1970/);
    process.env.VERCEL = "1";
    try {
      expect(String((await post({ count: false }, {}, "/api/stats/choice")).headers["set-cookie"])).toMatch(/Secure; Partitioned; SameSite=None/);
    } finally {
      delete process.env.VERCEL;
    }
    expect((await post({ count: "no" }, {}, "/api/stats/choice")).status).toBe(400);
    expect((await post({ count: false }, { Origin: "https://other.example" }, "/api/stats/choice")).status).toBe(403);
    // A telephone, not a robot.
    await post(parcel(), { "User-Agent": "Mozilla/5.0 (Linux; Android 13; CUBOT NOTE 21)" });
    expect(await total()).toBe(1);
  });

  it("a failing database costs one parcel, not the page", async () => {
    const spy = vi.spyOn(mongoose, "startSession").mockRejectedValue(new Error("mongodb://name:password@host"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await post(parcel())).status).toBe(503);
    expect(JSON.stringify(log.mock.calls)).not.toContain("password");
    spy.mockRestore();
    log.mockRestore();
    expect((await request(app).get("/uz")).status).toBe(200);
  });

  // The last one here: the counter is shared by all copies of the application in this process.
  it("has its own limit: statistics never use up the pages of a shared Wi-Fi", async () => {
    const own = createApp();
    let last = 0;
    for (let round = 0; round < 25 && last !== 429; round++) {
      const answers = await Promise.all(Array.from({ length: 25 }, () => request(own).post("/api/stats").set({ Host: "mall.example", Origin: "https://mall.example" }).send({})));
      last = answers.at(-1)!.status;
    }
    expect(last).toBe(429);
    // Refusing still works.
    expect((await request(own).post("/api/stats/choice").set({ Host: "mall.example", Origin: "https://mall.example" }).send({ count: false })).status).toBe(204);
    expect((await request(own).get("/uz")).status).toBe(200);
  });
});

describe("pages", () => {
  it("carry the script only while counting is on, and never on an error page", async () => {
    const script = 'src="/js/stats.js"';
    expect((await request(app).get("/uz")).text).toContain(script);
    expect((await request(app).get("/uz")).headers["set-cookie"]).toBeUndefined();
    expect((await request(app).get("/uz/nothing")).text).not.toContain(script);
    delete process.env.STATS;
    try {
      const off = createApp();
      const home = await request(off).get("/uz");
      expect(home.text).not.toContain(script);
      expect(home.text).not.toContain("data-promotion");
      expect((await request(off).get("/api/search?q=a")).body.meaning).toBeUndefined();
      expect((await request(off).post("/api/stats").set({ Host: "mall.example", Origin: "https://mall.example" }).send(parcel())).status).toBe(404);
    } finally {
      process.env.STATS = "on";
    }
  });

  it("a search says which store it meant, never the text", async () => {
    const { name } = (await Store.findOne({ slug }).lean())!;
    const meaning = async (q: string) => (await request(app).get("/api/search").query({ q })).body.meaning;
    expect(await meaning(name.uz)).toEqual({ found: true, store: slug });
    expect(await meaning("qwertyuiop")).toEqual({ found: false });
    expect(Object.keys(await meaning("a")).every((key) => ["found", "store", "category"].includes(key))).toBe(true);
    expect((await request(app).get("/uz/stores").query({ q: name.uz })).text).toContain("data-meaning=");
  });
});

describe("sets of stores", () => {
  it("a record keeps no more than 50 different ones: those that came once make room", async () => {
    const stores = (await Store.find().lean()).map((store) => store.slug).sort();
    const pairs = stores.flatMap((a, at) => stores.slice(at + 1).map((b) => [a, b])).slice(0, MOST_SETS + 5);
    const [often, ...rest] = pairs;
    for (const pair of [often!, often!, ...rest]) await countEvents(randomUUID(), phone, [{ type: "journeyStart", stores: pair }]);
    await countEvents(randomUUID(), phone, [{ type: "journeyStart", stores: often!.toReversed(), suggested: true }]);
    const day: any = await StatDay.findOne().lean();
    expect(Object.keys(day.sets)).toHaveLength(MOST_SETS);
    expect(day.sets[often!.join("+")]).toBe(3);
    expect(day.sets[pairs.at(-1)!.join("+")]).toBe(1);
    expect(day.sets[pairs[1]!.join("+")]).toBeUndefined();
    // Only the list is limited: every journey is in the sums.
    expect(day.n).toMatchObject({ journeys: pairs.length + 2, journeysSuggested: 1 });
  });
});

describe("readStats", () => {
  // 5 January 2027, 17:38 in Tashkent.
  const now = new Date("2027-01-05T12:38:00Z");
  const views = async (moment: string, times: number, source = phone) => {
    for (let index = 0; index < times; index++) await countEvents(randomUUID(), source, [{ type: "visit", again: false }], new Date(moment));
  };

  it("compares today only with the same finished hours of yesterday", async () => {
    await views("2027-01-02T10:00:00+05:00", 1);
    await views("2027-01-04T10:00:00+05:00", 4);
    await views("2027-01-04T17:10:00+05:00", 5);
    await views("2027-01-04T21:00:00+05:00", 7);
    await views("2027-01-05T09:00:00+05:00", 5);
    await views("2027-01-05T17:20:00+05:00", 3);
    const { cards, comparedUntil } = await readStats({ from: "2027-01-05", to: "2027-01-05", now });
    // The card shows all 8; the percentage compares 5 with 4.
    expect(cards.visits).toEqual({ now: 8, before: 4, change: 25 });
    expect(comparedUntil).toBe(17);
  });

  it("gives no percentage without honest data", async () => {
    expect((await readStats({ from: "2027-01-05", to: "2027-01-05", now })).since).toBeNull();
    await views("2027-01-04T10:00:00+05:00", 4);
    await views("2027-01-05T10:00:00+05:00", 4);
    // Yesterday was the first day of counting, perhaps not a whole one.
    expect((await readStats({ from: "2027-01-05", to: "2027-01-05", now })).cards.visits).toEqual({ now: 4, before: null, change: null });
    await views("2027-01-01T10:00:00+05:00", 1);
    const { cards } = await readStats({ from: "2027-01-05", to: "2027-01-05", now });
    expect(cards.visits.change).toBe(0);
    // Zero before: "more by how many percent" has no answer.
    expect(cards.routes).toEqual({ now: 0, before: 0, change: null });
    const midnight = new Date("2027-01-05T00:20:00+05:00");
    expect((await readStats({ from: "2027-01-05", to: "2027-01-05", now: midnight })).cards.visits.change).toBeNull();
  });

  it("gives no percentage when nobody was counting on one of the days", async () => {
    for (const day of ["01", "02", "04"]) await views(`2027-01-${day}T10:00:00+05:00`, 2);
    expect((await readStats({ from: "2027-01-04", to: "2027-01-04", now })).cards.visits.change).toBeNull();
    await views("2027-01-03T10:00:00+05:00", 1);
    expect((await readStats({ from: "2027-01-04", to: "2027-01-04", now })).cards.visits.change).toBe(100);
  });

  it("lists every day of the period, and can show one channel", async () => {
    await views("2027-01-01T10:00:00+05:00", 1);
    await views("2027-01-03T10:00:00+05:00", 2);
    await views("2027-01-04T10:00:00+05:00", 3, { ...phone, channel: "miniapp" });
    const all = await readStats({ from: "2027-01-03", to: "2027-01-04", now });
    expect(all.days).toEqual([{ day: "2027-01-03", count: 2 }, { day: "2027-01-04", count: 3 }]);
    expect(all.channels).toEqual({ site: 2, miniapp: 3 });
    expect((await readStats({ from: "2027-01-03", to: "2027-01-04", channel: "miniapp", now })).cards.visits.now).toBe(3);
    await expect(readStats({ from: "2027-01-04", to: "2027-01-03", now })).rejects.toThrow(RangeError);
  });

  it("steps: hours of a day, weeks from Monday, months", async () => {
    const seen = async (moment: string, times = 1) => {
      for (let index = 0; index < times; index++) await countEvents(randomUUID(), phone, [{ type: "view", page: "home" }], new Date(moment));
    };
    const read = (step: Step, to = "2027-01-05") => readSteps({ to, step, what: "views", now });
    await seen("2026-12-31T11:00:00+05:00", 2);
    await seen("2027-01-03T10:00:00+05:00", 3);
    await seen("2027-01-04T09:00:00+05:00", 4);
    await seen("2027-01-05T17:00:00+05:00", 5);

    const hours = await read("hour");
    expect(hours.points.map(({ count }) => count).slice(15)).toEqual([0, 0, 5, null, null, null, null, null, null]);
    expect(hours.before!.map(({ count }) => count).slice(8, 11)).toEqual([0, 4, 0]);
    // The first day of all: before its first hour nobody was counting.
    const first = await read("hour", "2026-12-31");
    expect(first.points.map(({ count }) => count).slice(9, 13)).toEqual([null, null, 2, 0]);
    expect([first.before, first.unfinished]).toEqual([null, false]);

    const days = (await read("day")).points;
    expect(days).toHaveLength(30);
    expect(days.slice(-6).map(({ count }) => count)).toEqual([2, null, null, 3, 4, 5]);
    // 4 January 2027 is a Monday. The week is not over: it ends today.
    const weeks = (await read("week")).points;
    expect(weeks.slice(-2)).toEqual([{ start: "2026-12-28", end: "2027-01-03", count: 5 }, { start: "2027-01-04", end: "2027-01-05", count: 9 }]);
    expect(weeks.at(-3)!.count).toBeNull();
    // A week in the past is shown to its end, whatever day was chosen.
    expect((await read("week", "2026-12-29")).points.at(-1)).toEqual({ start: "2026-12-28", end: "2027-01-03", count: 5 });
    const months = await read("month");
    expect(months.points).toHaveLength(12);
    expect(months.points[0]).toMatchObject({ start: "2026-02-01", end: "2026-02-28" });
    expect(months.points.slice(-2)).toEqual([{ start: "2026-12-01", end: "2026-12-31", count: 2 }, { start: "2027-01-01", end: "2027-01-05", count: 12 }]);
    expect(months.since).toBe("2026-12-31");
    expect(months.unfinished).toBe(true);
  });

  it("the days of one store, and what was chosen together only on demand", async () => {
    const at = (day: string) => new Date(`2027-01-${day}T10:00:00+05:00`);
    const stores = (await Store.find({ isActive: true }).limit(2).lean()).map((store) => store.slug).sort();
    await countEvents(randomUUID(), phone, [{ type: "journeyStart", stores }], at("03"));
    await countEvents(randomUUID(), phone, [{ type: "view", page: "store", store: stores[0]! }], at("04"));
    const days = { from: "2027-01-03", to: "2027-01-04", now };
    const one = await readStats({ ...days, store: stores[0], together: "sets" });
    expect(one.days.map(({ count }) => count)).toEqual([0, 1]);
    expect(one.pairs).toEqual({ [stores.join("+")]: 1 });
    expect(one.sets).toEqual({ [stores.join("+")]: 1 });
    expect((await readStats(days)).pairs).toEqual({});
  });
});
