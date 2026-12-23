// Replaces the old demo drawings and store photos with the current pictures, and adds the discount badge, in records that were seeded before.
// Usage: npm run demo:pictures            (only a database whose name ends with _dev)
//        npm run demo:pictures -- --live  (the live database; make a mongodump copy first)
import { existsSync } from "node:fs";
import mongoose from "mongoose";
import { connectDb } from "../src/db.js";
import { guardLiveDatabase } from "./live-guard.js";
import { updatePictures } from "./pictures-lib.js";

if (existsSync(".env")) process.loadEnvFile(".env");

try {
  await connectDb();
  const database = guardLiveDatabase();
  console.log(`Database: ${database}. Records updated: ${await updatePictures()}.`);
} catch (error) {
  console.error("Update failed:", error instanceof Error ? `${error.name}: ${error.message}` : "unknown error");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
