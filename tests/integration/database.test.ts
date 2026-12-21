import mongoose from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { connectDb } from "../../src/db.js";
import { AuditLog, Category, Floor, Store } from "../../src/models/index.js";
import { startTestDb } from "../helpers/db.js";

let stop: () => Promise<void>;

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
});
afterAll(async () => stop());

describe("seed", () => {
  it("can run twice without copies and keeps edited data", async () => {
    await seedDemo();
    await Store.updateOne({ slug: "sarbon" }, { phone: "+998901112233" });
    expect(await seedDemo()).toBe(0);
    expect(await Category.countDocuments()).toBe(5);
    expect(await Floor.countDocuments()).toBe(2);
    expect(await Store.countDocuments()).toBe(12);
    expect((await Store.findOne({ slug: "sarbon" }).orFail()).phone).toBe("+998901112233");
  });
});

describe("database rules", () => {
  it("does not allow two active stores in one zone", async () => {
    const taken = await Store.findOne({ slug: "sarbon" }).lean().orFail();
    const copy = Store.create({ ...taken, _id: undefined, slug: "second" });
    await expect(copy).rejects.toMatchObject({ code: 11000 });
  });

  it("rolls the change back when the journal record fails", async () => {
    const before = (await Store.findOne({ slug: "sarbon" }).orFail()).phone;
    const attempt = mongoose.connection.transaction(async (session) => {
      await Store.updateOne({ slug: "sarbon" }, { phone: "+998900000098" }, { session });
      // No required fields, so this write fails.
      await new AuditLog({}).save({ session });
    });
    await expect(attempt).rejects.toThrow("validation failed");
    expect((await Store.findOne({ slug: "sarbon" }).orFail()).phone).toBe(before);
  });
});
