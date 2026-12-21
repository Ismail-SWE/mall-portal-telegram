// Adds the missing demo records. It never changes or deletes existing ones.
// Usage: npm run seed            (only a database whose name ends with _dev)
//        npm run seed -- --live  (the live database; make a mongodump copy first)
import { existsSync } from "node:fs";
import mongoose from "mongoose";
import { connectDb } from "../src/db.js";
import * as models from "../src/models/index.js";
import { searchFields } from "../src/services/searchFields.js";
import { categories, floors, stores } from "./seed-data.js";

if (existsSync(".env")) process.loadEnvFile(".env");

// $setOnInsert writes only when the record is new; timestamps are set by hand for the same reason.
async function addIfMissing(model: mongoose.Model<any>, key: object, data: object): Promise<number> {
  const now = new Date();
  const result = await model.updateOne(
    key,
    { $setOnInsert: { ...data, createdAt: now, updatedAt: now } },
    { upsert: true, timestamps: false, runValidators: true },
  );
  return result.upsertedCount;
}

try {
  await connectDb();
  const database = mongoose.connection.name;
  if (!database.endsWith("_dev") && !process.argv.includes("--live")) {
    throw new Error(`"${database}" looks like the live database. Add --live if you really mean it.`);
  }

  // Create the indexes before writing, so the unique rules already apply.
  for (const model of Object.values(models)) await (model as mongoose.Model<any>).init();

  const { Category, Floor, Store } = models;
  let added = 0;
  for (const category of categories) added += await addIfMissing(Category, { slug: category.slug }, category);
  for (const floor of floors) added += await addIfMissing(Floor, { number: floor.number }, floor);

  for (const [index, row] of stores.entries()) {
    const [slug, uz, ru, categorySlug, floorNumber, zone, descriptionUz, descriptionRu, keywords] = row;
    const category = await Category.findOne({ slug: categorySlug }).orFail();
    const floor = await Floor.findOne({ number: floorNumber }).orFail();
    const name = { uz, ru };
    added += await addIfMissing(Store, { slug }, {
      slug,
      name,
      description: { uz: descriptionUz, ru: descriptionRu },
      categoryId: category._id,
      floorId: floor._id,
      zoneId: `z-${floorNumber}-0${zone}`,
      keywords: [...keywords],
      phone: `+9989000000${String(index + 1).padStart(2, "0")}`,
      imageUrl: `/img/demo/${categorySlug}.svg`,
      isActive: true,
      ...searchFields({ name, keywords: [...keywords] }),
    });
  }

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
