import type mongoose from "mongoose";
import { addDays, startOfDay, tashkentDay } from "../src/lib/tashkentTime.js";
import * as models from "../src/models/index.js";
import { searchFields } from "../src/services/searchFields.js";
import { categories, floors, mallSettings, PHONE, promotions, REMOVED_PROMOTIONS, stores, zoneId } from "./seed-data.js";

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

// One demo store as the database keeps it.
export function storeRecord(row: (typeof stores)[number], categoryId: mongoose.Types.ObjectId, floorId: mongoose.Types.ObjectId) {
  const [slug, brand, , floorNumber, zone, uz, ru, keywords] = row;
  const name = { uz: brand, ru: brand };
  return {
    slug,
    name,
    description: { uz, ru },
    categoryId,
    floorId,
    zoneId: zoneId(floorNumber, zone),
    keywords: [...keywords],
    phone: PHONE,
    imageUrl: `/img/stores/${slug}.webp`,
    isActive: true,
    ...searchFields({ name, keywords: [...keywords] }),
  };
}

// Adds the missing demo promotions and returns how many it added. Existing ones, also edited ones, are not touched.
export async function addPromotions(now = new Date()): Promise<number> {
  const today = tashkentDay(now);
  // Everything is read first: if a store is missing, nothing is written.
  const records = await Promise.all(
    promotions.map(async ({ id, store, firstDay, lastDay, image, discountPercent, title, terms }) => ({
      id,
      data: {
        type: store ? "store" : "mall",
        ...(store && { storeId: (await models.Store.findOne({ slug: store }).orFail())._id }),
        title,
        terms,
        imageUrl: `/img/photos/${image}.webp`,
        ...(discountPercent && { discountPercent }),
        startsAt: startOfDay(addDays(today, firstDay)),
        // The day after the last day, because endsAt itself is not included.
        endsAt: startOfDay(addDays(today, lastDay + 1)),
        isActive: true,
      },
    })),
  );
  let added = 0;
  for (const { id, data } of records) added += await addIfMissing(models.Promotion, { _id: id }, data);
  return added;
}

// Switches off the demo promotions that are no longer wanted and returns how many it changed. Nothing is deleted.
export async function hidePromotions(): Promise<number> {
  return (await models.Promotion.updateMany({ _id: { $in: REMOVED_PROMOTIONS }, isActive: true }, { isActive: false })).modifiedCount;
}

// Adds the missing demo records and returns how many it added. The database must be connected.
export async function seedDemo(now = new Date()): Promise<number> {
  // Create the indexes before writing, so the unique rules already apply.
  for (const model of Object.values(models)) await (model as mongoose.Model<any>).init();

  const { Category, Floor, MallSettings, Store } = models;
  let added = 0;
  for (const category of categories) added += await addIfMissing(Category, { slug: category.slug }, category);
  for (const floor of floors) added += await addIfMissing(Floor, { number: floor.number }, floor);

  for (const row of stores) {
    const [slug, , categorySlug, floorNumber] = row;
    const category = await Category.findOne({ slug: categorySlug }).orFail();
    const floor = await Floor.findOne({ number: floorNumber }).orFail();
    added += await addIfMissing(Store, { slug }, storeRecord(row, category._id, floor._id));
  }

  // The empty key means "any record": there is only one mall.
  added += await addIfMissing(MallSettings, {}, mallSettings);

  return added + (await addPromotions(now));
}
