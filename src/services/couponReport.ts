import type { Types } from "mongoose";
import { requireDb } from "../db.js";
import { addDays, startOfDay } from "../lib/tashkentTime.js";
import { Coupon, CouponCampaign } from "../models/index.js";
import { type Channel, type Step, stepStarts } from "./statsReport.js";

// The numbers of the coupons for the admin panel. They are counted from the coupons themselves, one record for each, so nothing can be
// counted twice, and a use that was taken back disappears by itself. This file only reads: with coupons never switched on it finds nothing.

// The coupons that were given in the chosen days, and what has become of them until now. So the parts always make the whole.
// counted...: only those of people who did not refuse the statistics; their views are counted, so only they belong beside the views.
export type CouponNumbers = { issued: number; used: number; active: number; expired: number; cancelled: number; countedIssued: number; countedUsed: number };

const NOTHING: CouponNumbers = { issued: 0, used: 0, active: 0, expired: 0, cancelled: 0, countedIssued: 0, countedUsed: 0 };
export function total(list: Iterable<CouponNumbers>): CouponNumbers {
  const sum = { ...NOTHING };
  for (const numbers of list) for (const name of Object.keys(sum) as (keyof CouponNumbers)[]) sum[name] += numbers[name];
  return sum;
}

export async function readCampaigns() {
  await requireDb();
  return CouponCampaign.find().select("promotionId storeId title storeName").lean();
}

type Question = { campaigns: Types.ObjectId[]; from: string; to: string; channel?: Channel; now?: Date };

export async function readCoupons({ campaigns, from, to, channel, now = new Date() }: Question) {
  await requireDb();
  const expired = { $sum: { $cond: [{ $and: [{ $eq: ["$status", "active"] }, { $lte: ["$expiresAt", now] }] }, 1, 0] } };
  const of = (status: string, ...more: object[]) => ({ $sum: { $cond: [{ $and: [{ $eq: ["$status", status] }, ...more] }, 1, 0] } });
  const rows = await Coupon.aggregate<{ _id: { campaign: Types.ObjectId; store?: Types.ObjectId } } & Omit<CouponNumbers, "active">>([
    { $match: { campaignId: { $in: campaigns }, issuedAt: { $gte: startOfDay(from), $lt: startOfDay(addDays(to, 1)) }, ...(channel && { channel }) } },
    {
      $group: {
        // "store": where it was used. A promotion of the whole mall works in every store.
        _id: { campaign: "$campaignId", store: "$used.storeId" },
        issued: { $sum: 1 },
        used: of("used"),
        expired,
        cancelled: of("cancelled"),
        countedIssued: { $sum: { $cond: ["$counted", 1, 0] } },
        countedUsed: of("used", { $eq: ["$counted", true] }),
      },
    },
  ]);
  const perCampaign = new Map<string, CouponNumbers>();
  const usedIn = new Map<string, number>();
  for (const { _id, ...counts } of rows) {
    const numbers = { ...counts, active: counts.issued - counts.used - counts.expired - counts.cancelled };
    const id = String(_id.campaign);
    perCampaign.set(id, total([perCampaign.get(id) ?? NOTHING, numbers]));
    if (_id.store && counts.used > 0) usedIn.set(String(_id.store), (usedIn.get(String(_id.store)) ?? 0) + counts.used);
  }
  return { perCampaign, usedIn };
}

// Given and used by the day, week or month, up to the day "to". Here a use stands on the day when it happened.
export async function readCouponSteps({ campaigns, to, step, channel, now = new Date() }: Omit<Question, "from"> & { step: Exclude<Step, "hour"> }) {
  await requireDb();
  const { today, last, starts } = stepStarts(to, step, now);
  const range = { $gte: startOfDay(starts[0]!), $lt: startOfDay(addDays(last, 1)) };
  const perDay = async (field: "issuedAt" | "used.at") => {
    const days = await Coupon.aggregate<{ _id: string; count: number }>([
      { $match: { campaignId: { $in: campaigns }, [field]: range, ...(channel && { channel }) } },
      { $group: { _id: { $dateToString: { date: `$${field}`, format: "%Y-%m-%d", timezone: "Asia/Tashkent" } }, count: { $sum: 1 } } },
    ]);
    return starts.map((start, index) => {
      const next = starts[index + 1] ?? addDays(last, 1);
      return { start, end: addDays(next, -1), count: days.reduce((sum, { _id, count }) => sum + (_id >= start && _id < next ? count : 0), 0) };
    });
  };
  const [issued, used] = await Promise.all([perDay("issuedAt"), perDay("used.at")]);
  return { issued, used, unfinished: last === today };
}
