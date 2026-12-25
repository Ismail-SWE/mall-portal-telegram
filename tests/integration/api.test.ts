import mongoose from "mongoose";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import { startTestDb } from "../helpers/db.js";

let app: ReturnType<typeof createApp>;
let stop: () => Promise<void>;
// Every test is another visitor, so the counters do not mix.
let ip = "";
let visitor = 0;

beforeAll(async () => {
  process.env.VERCEL = "1";
  app = createApp();
  stop = await startTestDb();
  await connectDb();
  await seedDemo();
});
afterAll(async () => {
  delete process.env.VERCEL;
  await stop();
});
beforeEach(() => {
  ip = `203.0.113.${++visitor}`;
});
afterEach(() => vi.restoreAllMocks());

const get = (path: string, from = ip) => request(app).get(path).set("X-Forwarded-For", from);
const api = async (query: string) => (await get(`/api/search?${query}`)).body.stores as { url: string }[];

async function sendMany(times: number, path: string) {
  const answers = await Promise.all(Array.from({ length: times }, () => get(path)));
  return answers.map((answer) => answer.status);
}

describe("/api/search", () => {
  it.each(["q=chanel", "q=шарф&lang=ru", "q=kiyim&floor=2", "category=shoes", "", "floor=abc&q=chanel&q=sharf", "category[$ne]=men", "q=.*"])(
    "gives the same stores in the same order as the catalogue: %s",
    async (query) => {
      const lang = query.includes("lang=ru") ? "ru" : "uz";
      const html = (await get(`/${lang}/stores?${query}`)).text;
      const onPage = [...html.matchAll(/class="card-link" href="(\/\w\w\/stores\/[^"]+)"/g)].map((match) => match[1]);
      expect((await api(query)).map((store) => store.url)).toEqual(onPage);
    },
  );

  it("returns public fields only", async () => {
    expect(await api("q=gucci&lang=ru")).toEqual([
      {
        url: "/ru/stores/gucci",
        mapUrl: "/ru/map?store=gucci",
        name: "Gucci",
        category: "Женская одежда",
        floor: "1 этаж",
        imageUrl: "/img/stores/gucci.webp?v=dev",
        promotion: "Скидка 20% на шарфы",
        discount: "−20%",
      },
    ]);
  });

  it("answers unknown addresses with JSON", async () => {
    const response = await get("/api/none");
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 404 });
  });
});

describe("rate limit", () => {
  it("refuses request 61 of one address, also when they arrive together", async () => {
    const statuses = await sendMany(60, "/api/search?q=chanel");
    expect(new Set(statuses)).toEqual(new Set([200]));

    const refused = await get("/api/search?q=chanel");
    expect(refused.status).toBe(429);
    expect(refused.body).toEqual({ error: 429 });
    expect(Number(refused.headers["retry-after"])).toBeGreaterThan(0);
    expect(Number(refused.headers["retry-after"])).toBeLessThanOrEqual(60);

    // The catalogue search shares the counter and answers with a page in its language.
    const page = await get("/ru/stores?q=chanel");
    expect(page.status).toBe(429);
    expect(page.headers["retry-after"]).toBeDefined();
    expect(page.text).toContain("Слишком много запросов");

    // Ordinary browsing and other visitors are not affected.
    expect((await get("/uz/stores?floor=1")).status).toBe(200);
    expect((await get("/api/search?q=chanel", "198.51.100.1")).status).toBe(200);
  });

  it("cannot be avoided with a forged forwarded address", async () => {
    // Vercel appends the real address; everything before it is typed by the visitor.
    await Promise.all(Array.from({ length: 60 }, (_, i) => get("/api/search?q=a", `10.0.0.${i}, ${ip}`)));
    expect((await get("/api/search?q=a", `10.9.9.9, ${ip}`)).status).toBe(429);
  });

  it("allows 300 visits a minute on pages without a search, but never limits the bot", async () => {
    const statuses = await sendMany(300, "/uz/nothing");
    expect(new Set(statuses)).toEqual(new Set([404]));
    expect((await get("/uz/stores?category=women")).status).toBe(429);
    expect((await get("/health")).status).toBe(429);
    expect((await request(app).post("/bot/webhook").set("X-Forwarded-For", ip)).status).not.toBe(429);
  });

  it("answers 503 at once when the database is gone", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const gone = Object.assign(new Error("secret-host:27017"), { name: "MongoServerSelectionError" });
    vi.spyOn(mongoose.connection.collection("rateLimits"), "findOneAndUpdate").mockRejectedValue(gone);
    const response = await get("/api/search?q=chanel");
    expect(response.status).toBe(503);
    expect(response.text).not.toContain("secret-host");
  });

  it("stores no address and lets MongoDB delete the counters", async () => {
    await get("/api/search?q=chanel");
    const collection = mongoose.connection.collection("rateLimits");
    expect(JSON.stringify(await collection.find().toArray())).not.toContain("203.0.113");
    expect(await collection.indexes()).toContainEqual(expect.objectContaining({ key: { expire: -1 }, expireAfterSeconds: 0 }));
  });

  it("keeps counting in memory when the shared counter fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(mongoose.connection.collection("rateLimits"), "findOneAndUpdate").mockRejectedValue(new Error("store down"));
    expect(new Set(await sendMany(60, "/api/search?q=chanel"))).toEqual(new Set([200]));
    expect((await get("/api/search?q=chanel")).status).toBe(429);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("Rate limit store failed"), "Error");
  });
});
