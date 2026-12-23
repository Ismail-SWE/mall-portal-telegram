import { requireDb } from "../db.js";
import { Category, Floor, MallSettings } from "../models/index.js";

// Null until the mall details are filled in.
export async function findMall() {
  await requireDb();
  return MallSettings.findOne().lean();
}

export async function listCategories() {
  await requireDb();
  return Category.find({ isActive: true }).sort({ order: 1 }).select("slug name").lean();
}

export async function listFloors() {
  await requireDb();
  return Floor.find().sort({ number: 1 }).select("number name").lean();
}
