import type mongoose from "mongoose";
import { addDays, startOfDay, tashkentDay } from "../src/lib/tashkentTime.js";
import * as models from "../src/models/index.js";
import { searchFields } from "../src/services/searchFields.js";
import { categories, floors, mallSettings, promotions, stores } from "./seed-data.js";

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

// Adds the missing demo records and returns how many it added. The database must be connected.
export async function seedDemo(now = new Date()): Promise<number> {
  // Create the indexes before writing, so the unique rules already apply.
  for (const model of Object.values(models)) await (model as mongoose.Model<any>).init();

  const { Category, Floor, MallSettings, Promotion, Store } = models;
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
      imageUrl: `/img/photos/${slug}.webp`,
      isActive: true,
      ...searchFields({ name, keywords: [...keywords] }),
    });
  }

  // The empty key means "any record": there is only one mall.
  added += await addIfMissing(MallSettings, {}, mallSettings);

  const today = tashkentDay(now);
  for (const { id, store, firstDay, lastDay, image, discountPercent, title, terms } of promotions) {
    const owner = store ? { storeId: (await Store.findOne({ slug: store }).orFail())._id } : {};
    added += await addIfMissing(Promotion, { _id: id }, {
      type: store ? "store" : "mall",
      ...owner,
      title,
      terms,
      imageUrl: `/img/photos/${image}.webp`,
      ...(discountPercent && { discountPercent }),
      startsAt: startOfDay(addDays(today, firstDay)),
      // The day after the last day, because endsAt itself is not included.
      endsAt: startOfDay(addDays(today, lastDay + 1)),
      isActive: true,
    });
  }

  return added;
}
