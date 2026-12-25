// Creates the first admin from ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD. An admin that exists is not changed.
// Usage: npm run seed:admin                      (only a database whose name ends with _dev)
//        npm run seed:admin -- --reset-password  (a new password for the existing admin; ends all open logins)
//        npx tsx --env-file=.env.live scripts/seed-admin.ts --live  (the live database; make a backup first)
import { existsSync } from "node:fs";
import mongoose from "mongoose";
import { firstAdmin } from "../src/config/env.js";
import { connectDb } from "../src/db.js";
import { saveAdmin } from "../src/services/adminService.js";
import { guardLiveDatabase } from "./live-guard.js";

// Not together with another file: a password missing in .env.live must be an error, not the local password.
if (!process.env.MONGODB_URI && existsSync(".env")) process.loadEnvFile(".env");

try {
  const admin = firstAdmin();
  await connectDb();
  const database = guardLiveDatabase();
  const result = await saveAdmin(admin, process.argv.includes("--reset-password"));
  const text = {
    created: "The admin was created.",
    changed: "The password was changed and all open logins were ended.",
    exists: "This admin exists already, nothing was changed. For a new password add --reset-password.",
  };
  console.log(`Database: ${database}. ${text[result]}`);
} catch (error) {
  console.error("Failed:", error instanceof Error ? `${error.name}: ${error.message}` : "unknown error");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
