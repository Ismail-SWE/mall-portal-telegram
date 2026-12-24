// Adds the 12 newer demo stores and their zones to an already seeded database. Run it once, after the new version is deployed.
// Usage: npx tsx scripts/more-stores.ts                                  (only a database whose name ends with _dev)
//        npx tsx --env-file=.env.live scripts/more-stores.ts --live      (the live database; it makes and checks a backup first)
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import mongoose from "mongoose";
import { connectDb } from "../src/db.js";
import { addMoreStores } from "./more-stores-lib.js";
import { guardLiveDatabase } from "./live-guard.js";

if (existsSync(".env")) process.loadEnvFile(".env");

try {
  await connectDb();
  const database = guardLiveDatabase();
  // The backup script fails if the copy cannot be restored, and then nothing is changed here.
  if (!database.endsWith("_dev")) execFileSync(process.execPath, ["--import", "tsx", "scripts/backup.ts"], { stdio: "inherit" });
  console.log(`Database: ${database}. Records changed: ${await addMoreStores()}.`);
} catch (error) {
  console.error("Update failed:", error instanceof Error ? `${error.name}: ${error.message}` : "unknown error");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
