import request from "supertest";
import { expect, it } from "vitest";
import { createApp } from "../../src/app.js";

it("every page says 503 while the database is down", async () => {
  process.env.MONGODB_URI = "mongodb://127.0.0.1:1/mohirmall_dev";
  const app = createApp();
  // Together, so all pages wait for the same 5 second connection attempt.
  await Promise.all([
    request(app)
      .get("/api/search?q=chanel")
      .expect(503, { error: 503 }),
    ...["", "/stores", "/stores?q=chanel", "/stores/chanel", "/promotions", "/about"].map(async (path) => {
      const response = await request(app).get(`/uz${path}`);
      expect(response.status, path).toBe(503);
      expect(response.text).toContain("Xizmat vaqtincha ishlamayapti");
    }),
  ]);
});
