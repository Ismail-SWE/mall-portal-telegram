// Replaces the invented phones and address of the first seed with the current ones.
// Usage: npx tsx scripts/demo-contacts.ts         (only a database whose name ends with _dev)
//        npx tsx scripts/demo-contacts.ts --live  (the live database; make a mongodump copy first)
import { existsSync } from "node:fs";
import mongoose from "mongoose";
import { connectDb } from "../src/db.js";
import { guardLiveDatabase } from "./live-guard.js";
import { updateContacts } from "./contacts-lib.js";

if (existsSync(".env")) process.loadEnvFile(".env");

try {
  await connectDb();
  const database = guardLiveDatabase();
  console.log(`Database: ${database}. Changes: ${await updateContacts()}.`);
} catch (error) {
  console.error("Update failed:", error instanceof Error ? `${error.name}: ${error.message}` : "unknown error");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
