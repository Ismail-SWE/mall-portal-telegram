// Adds the missing demo records. It never changes or deletes existing ones.
// Usage: npm run seed            (only a database whose name ends with _dev)
//        npm run seed -- --live  (the live database; make a mongodump copy first)
import { existsSync } from "node:fs";
import mongoose from "mongoose";
import { connectDb } from "../src/db.js";
import * as models from "../src/models/index.js";
import { seedDemo } from "./seed-lib.js";

if (existsSync(".env")) process.loadEnvFile(".env");

try {
  await connectDb();
  const database = mongoose.connection.name;
  if (!database.endsWith("_dev") && !process.argv.includes("--live")) {
    throw new Error(`"${database}" looks like the live database. Add --live if you really mean it.`);
  }

  const added = await seedDemo();
  const { Category, Floor, Store } = models;

  console.log(`Database: ${database}. Added now: ${added}.`);
  console.log(
    `Total: ${await Category.countDocuments()} categories, ${await Floor.countDocuments()} floors, ${await Store.countDocuments()} stores.`,
  );
} catch (error) {
  console.error("Seed failed:", error instanceof Error ? `${error.name}: ${error.message}` : "unknown error");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
