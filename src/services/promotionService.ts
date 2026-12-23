import type { Types } from "mongoose";
import { requireDb } from "../db.js";
import { Promotion, Store } from "../models/index.js";

// The only place that decides whether a promotion is visible (ARCHITECTURE 3.6).
// endsAt is the first moment when it is no longer shown.
export async function activeFilter(now: Date) {
  const activeStores = await Store.find({ isActive: true }).select("_id").lean();
  return {
    isActive: true,
    startsAt: { $lte: now },
    endsAt: { $gt: now },
    $or: [{ type: "mall" as const }, { type: "store" as const, storeId: { $in: activeStores.map((store) => store._id) } }],
  };
}

// Promotions visible now, the ones that end first at the top. With storeId: only that store's promotions.
export async function findActivePromotions({ now = new Date(), storeId }: { now?: Date; storeId?: Types.ObjectId } = {}) {
  await requireDb();
  return Promotion.find({ ...(await activeFilter(now)), ...(storeId && { storeId }) })
    .sort({ endsAt: 1, _id: 1 })
    .populate<{ storeId?: { _id: Types.ObjectId; slug: string; name: { uz: string; ru: string } } }>({
      path: "storeId",
      model: Store,
      select: "slug name",
    })
    .lean();
}
