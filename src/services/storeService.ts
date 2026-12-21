import type { Types } from "mongoose";
import { connectDb } from "../db.js";
import { HttpError } from "../lib/httpError.js";
import { Category, Floor, Store } from "../models/index.js";

type Text = { uz: string; ru: string };

// Returns null when there is no active store with this address.
export async function findActiveStore(slug: string) {
  // A database that is down must say "unavailable" (503), never "not found".
  await connectDb().catch(() => {
    throw new HttpError(503, "Database is unavailable");
  });
  return Store.findOne({ slug, isActive: true })
    .populate<{ categoryId: { _id: Types.ObjectId; name: Text } }>({ path: "categoryId", model: Category, select: "name" })
    .populate<{ floorId: { _id: Types.ObjectId; name: Text } }>({ path: "floorId", model: Floor, select: "name" })
    .lean();
}
