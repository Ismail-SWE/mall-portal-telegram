// Rebuilds searchText and searchKey after the rules in src/lib/normalize.ts change.
// Usage: npm run search:reindex            (only a database whose name ends with _dev)
//        npm run search:reindex -- --live  (the live database; make a mongodump copy first)
import { existsSync } from "node:fs";
import mongoose from "mongoose";
import { connectDb } from "../src/db.js";
import { guardLiveDatabase } from "./live-guard.js";
import { reindexStores } from "./reindex-lib.js";

if (existsSync(".env")) process.loadEnvFile(".env");

try {
  await connectDb();
  const database = guardLiveDatabase();
  console.log(`Database: ${database}. Stores updated: ${await reindexStores()}.`);
} catch (error) {
  console.error("Reindex failed:", error instanceof Error ? `${error.name}: ${error.message}` : "unknown error");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
