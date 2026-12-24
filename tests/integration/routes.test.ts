import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import { Store } from "../../src/models/index.js";
import { startTestDb } from "../helpers/db.js";

const app = createApp();
let stop: () => Promise<void>;

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
  await seedDemo();
});
afterAll(async () => stop());

describe("route order", () => {
  it("/health is not treated as a language", async () => {
    const response = await request(app).get("/health");
    expect(response.type).toBe("application/json");
  });

  it("/ redirects to the browser language", async () => {
    expect((await request(app).get("/")).headers.location).toBe("/uz");
    expect((await request(app).get("/").set("Accept-Language", "ru")).headers.location).toBe("/ru");
  });

  it("an unknown language is a 404", async () => {
    expect((await request(app).get("/xx")).status).toBe(404);
  });
});

describe("store page", () => {
  it("shows the store in both languages", async () => {
    const uz = await request(app).get("/uz/stores/tom-ford");
    const ru = await request(app).get("/ru/stores/tom-ford");
    expect(uz.status).toBe(200);
    expect(uz.text).toContain("Erkaklar kiyimi");
    expect(ru.text).toContain("Мужская одежда");
  });

  it("is a 404 for an unknown or inactive store", async () => {
    expect((await request(app).get("/uz/stores/yoq")).status).toBe(404);
    await Store.updateOne({ slug: "chanel" }, { isActive: false });
    expect((await request(app).get("/uz/stores/chanel")).status).toBe(404);
  });
});
