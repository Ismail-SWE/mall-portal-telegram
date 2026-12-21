import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { startTestDb } from "../helpers/db.js";

describe("/health", () => {
  let stop: (() => Promise<void>) | undefined;
  afterAll(async () => stop?.());

  it("says 503 while the database is down and 200 after it comes back", async () => {
    const app = createApp();
    process.env.MONGODB_URI = "mongodb://127.0.0.1:1/mohirmall_dev";
    const down = await request(app).get("/health");
    expect(down.status).toBe(503);
    expect(down.body).toMatchObject({ status: "degraded", db: "down" });

    stop = await startTestDb();
    const up = await request(app).get("/health");
    expect(up.status).toBe(200);
    expect(up.body).toMatchObject({ status: "ok", db: "ok" });
  });
});
