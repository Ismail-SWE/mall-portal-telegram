import type { Types } from "mongoose";
import { requireDb } from "../db.js";
import { Category, Floor, Store } from "../models/index.js";

type Text = { uz: string; ru: string };

// Returns null when there is no active store with this address.
export async function findActiveStore(slug: string) {
  await requireDb();
  return Store.findOne({ slug, isActive: true })
    .populate<{ categoryId: { _id: Types.ObjectId; slug: string; name: Text } }>({ path: "categoryId", model: Category, select: "slug name" })
    .populate<{ floorId: { _id: Types.ObjectId; number: number; name: Text } }>({ path: "floorId", model: Floor, select: "number name" })
    .lean();
}

// For the sitemap: only stores that a visitor can open.
export async function listStoreSlugs(): Promise<string[]> {
  await requireDb();
  const stores = await Store.find({ isActive: true }).sort({ slug: 1 }).select("slug").lean();
  return stores.map((store) => store.slug);
}
