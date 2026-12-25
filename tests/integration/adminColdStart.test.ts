import mongoose from "mongoose";
import { expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { hashPassword } from "../../src/services/adminService.js";
import { EMAIL, ORIGIN, PASSWORD, tryLogin } from "../helpers/admin.js";
import { startTestDb } from "../helpers/db.js";

// A new copy of the server on Vercel has no database connection yet. The other tests connect before they begin.
it("the login works as the first request of a new server", async () => {
  const stop = await startTestDb();
  // Another connection, not the one of the application.
  const client = await new mongoose.mongo.MongoClient(process.env.MONGODB_URI!).connect();
  try {
    await client.db().collection("admins").insertOne({ email: EMAIL, name: "Admin", passwordHash: await hashPassword(PASSWORD), isActive: true, sessionVersion: 0 });
    Object.assign(process.env, { PUBLIC_BASE_URL: ORIGIN, JWT_SECRET: "j".repeat(40), CSRF_SECRET: "c".repeat(40) });
    expect(mongoose.connection.readyState).toBe(0);
    expect((await tryLogin(createApp())).status).toBe(303);
  } finally {
    await client.close();
    await stop();
  }
});
