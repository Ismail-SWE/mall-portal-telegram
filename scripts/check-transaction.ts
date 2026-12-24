// Proves on the real Atlas cluster that a change and its journal record are saved together or not at all.
// Usage: npm run check:transaction   (only a _dev database; it restores what it changed)
import { existsSync } from "node:fs";
import mongoose from "mongoose";
import { connectDb } from "../src/db.js";
import { AuditLog, Store } from "../src/models/index.js";

if (existsSync(".env")) process.loadEnvFile(".env");

const adminName = "transaction-check";

async function changePhone(phone: string, action: string) {
  await mongoose.connection.transaction(async (session) => {
    const store = await Store.findOneAndUpdate({ slug: "tom-ford" }, { phone }, { session }).orFail();
    const record = new AuditLog({ adminId: new mongoose.Types.ObjectId(), adminName, action, entityType: "store", entityId: store._id });
    await record.save({ session });
  });
}

function expect(condition: boolean, text: string) {
  if (!condition) throw new Error(`FAILED: ${text}`);
  console.log(`OK: ${text}`);
}

try {
  await connectDb();
  if (!mongoose.connection.name.endsWith("_dev")) throw new Error("Run this only on a _dev database.");
  await AuditLog.init();

  const phoneNow = async () => (await Store.findOne({ slug: "tom-ford" }).orFail()).phone;
  const records = () => AuditLog.countDocuments({ adminName });
  const original = await phoneNow();
  if (!original) throw new Error("The demo store has no phone. Run npm run seed first.");

  try {
    await changePhone("+998900000099", "update");
    expect((await phoneNow()) === "+998900000099" && (await records()) === 1, "both writes were saved");

    // "broken" is not an allowed action, so the journal write fails after the phone was changed.
    const error = await changePhone("+998900000098", "broken").then(() => null, (e: Error) => e);
    expect(error?.name === "ValidationError", "the journal write failed on purpose");
    expect((await phoneNow()) === "+998900000099", "the phone change was rolled back");
    expect((await records()) === 1, "no extra journal record appeared");
  } finally {
    await Store.updateOne({ slug: "tom-ford" }, { phone: original });
    await AuditLog.deleteMany({ adminName });
  }
} catch (error) {
  console.error(error instanceof Error ? `${error.name}: ${error.message}` : "unknown error");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
