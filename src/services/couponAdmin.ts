import type { ClientSession, Types } from "mongoose";
import { FormError } from "../lib/formError.js";
import { HttpError } from "../lib/httpError.js";
import { addDays, startOfDay } from "../lib/tashkentTime.js";
import { Coupon, CouponCampaign, CouponHolder, type Promotion } from "../models/index.js";
import type { CouponInput } from "../validators/adminForms.js";
import { type Actor, type Entry, withAudit } from "./auditService.js";
import { HOLD_DAYS, prepareCoupons, purgeTimes, stateOf, undoCoupon } from "./couponService.js";

// What the admin does with the coupons. Every change is one transaction with its record in the history.
// The history uses only actions and names that 1.4.0 can show too: after a rollback its page must not break.

const LOCKED = "Kupon berilgan, shuning uchun bu o'zgarmaydi. Boshqa shart kerak bo'lsa, tarqatishni to'xtatib, yangi aksiya oching";
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const words = (text?: { uz: string; ru: string } | null) => (text ? { uz: text.uz, ru: text.ru } : undefined);

// Called by savePromotion inside its transaction. "coupons": undefined = the form had no such part, null = switched off.
// Returns whether anything about the coupons is different now.
export async function saveCampaign(promotion: InstanceType<typeof Promotion>, coupons: CouponInput | null | undefined, storeName: { uz: string; ru: string } | undefined, session: ClientSession): Promise<boolean> {
  const campaign = await CouponCampaign.findOne({ promotionId: promotion._id }).session(session);
  if (!campaign && !coupons) return false;

  if (campaign && campaign.issued > 0) {
    const errors: Record<string, string> = {};
    if (String(campaign.storeId ?? "") !== String(promotion.storeId ?? "")) errors.storeId = LOCKED;
    if ((campaign.discountPercent ?? null) !== (promotion.discountPercent ?? null)) errors.discountPercent = LOCKED;
    for (const lang of ["uz", "ru"] as const) if (campaign.terms[lang] !== promotion.terms[lang]) errors[`terms_${lang}`] = LOCKED;
    if (coupons) {
      for (const lang of ["uz", "ru"] as const) if ((campaign.rules?.[lang] ?? "") !== (coupons.rules?.[lang] ?? "")) errors[`couponRules_${lang}`] = LOCKED;
      if (coupons.limit < campaign.issued) errors.couponLimit = `${campaign.issued} ta kupon berib bo'lingan. Bundan kam bo'lmaydi`;
      // By then the marks "one for each person" are deleted: everybody could take a second coupon.
      if (Date.now() > campaign.useUntil.getTime() + HOLD_DAYS * 24 * 60 * 60 * 1000 && startOfDay(addDays(coupons.lastDay, 1)) > campaign.useUntil)
        errors.couponLastDay = "Kuponlar tugaganiga ko'p bo'ldi, endi uzaytirib bo'lmaydi. Yangi aksiya yarating";
      else if (startOfDay(addDays(coupons.lastDay, 1)) < campaign.useUntil) errors.couponLastDay = "Kupon berilgan, muddatni faqat uzaytirish mumkin";
    }
    if (coupons === null && campaign.status !== "cancelled") errors.couponOn = "Kupon berilgan. To'xtatish yoki bekor qilish uchun «Kuponlar» sahifasini oching";
    if (Object.keys(errors).length > 0) throw new FormError(errors);
  }
  if (campaign && coupons === null && campaign.issued === 0) {
    await campaign.deleteOne({ session });
    return true;
  }

  const record = campaign ?? new CouponCampaign({ promotionId: promotion._id });
  // The copy of what is promised. After the first coupon only the title can still differ here, for a spelling mistake.
  const copy = { title: words(promotion.title), terms: words(promotion.terms), storeId: promotion.storeId ?? undefined, storeName: words(storeName), discountPercent: promotion.discountPercent ?? undefined };
  for (const [name, value] of Object.entries(copy)) {
    if (!same(name === "storeId" || name === "discountPercent" ? record.get(name) : words(record.get(name)), value)) record.set(name, value);
  }
  if (coupons && record.status !== "cancelled") {
    const useUntil = startOfDay(addDays(coupons.lastDay, 1));
    const moved = campaign && campaign.useUntil.getTime() !== useUntil.getTime();
    record.set({ limit: coupons.limit, useUntil });
    if (!same(words(record.rules), coupons.rules)) record.set("rules", coupons.rules);
    if (moved) {
      // Also the given coupons get the new last day: so the mall gives back the time when the tills did not work.
      const purge = purgeTimes(useUntil);
      await Coupon.updateMany({ campaignId: record._id }, { $set: { expiresAt: useUntil, purgeAt: purge.coupon } }, { session });
      await CouponHolder.updateMany({ campaignId: record._id }, { $set: { purgeAt: purge.holder } }, { session });
    }
  }
  if (!record.isModified()) return false;
  await record.save({ session });
  return true;
}

// Called by deletePromotion. Given coupons are a promise, so their campaign cannot be deleted.
export async function dropCampaign(promotionId: Types.ObjectId, session: ClientSession): Promise<void> {
  const campaign = await CouponCampaign.findOne({ promotionId }).session(session);
  if (campaign && campaign.issued > 0) throw new FormError({ form: "Bu aksiyada kupon berilgan, uni o'chirib bo'lmaydi. Saytdan yashiring: olingan kuponlar muddatigacha ishlaydi" });
  await campaign?.deleteOne({ session });
}

export async function readCampaign(promotionId: string, now = new Date()) {
  await prepareCoupons();
  const campaign = await CouponCampaign.findOne({ promotionId: { $eq: promotionId } }).lean();
  if (!campaign) return null;
  const [counts] = await Coupon.aggregate<{ used: number; cancelled: number; expired: number; all: number }>([
    { $match: { campaignId: campaign._id } },
    {
      $group: {
        _id: null,
        all: { $sum: 1 },
        used: { $sum: { $cond: [{ $eq: ["$status", "used"] }, 1, 0] } },
        cancelled: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] } },
        expired: { $sum: { $cond: [{ $and: [{ $eq: ["$status", "active"] }, { $lte: ["$expiresAt", now] }] }, 1, 0] } },
      },
    },
  ]);
  const { all = 0, used = 0, cancelled = 0, expired = 0 } = counts ?? {};
  return { ...campaign, counts: { all, used, cancelled, expired, active: all - used - cancelled - expired } };
}

// How many coupons each promotion has, for the list.
export async function listCampaigns() {
  await prepareCoupons();
  return CouponCampaign.find().select("promotionId limit issued status useUntil rules").lean();
}

type Campaign = InstanceType<typeof CouponCampaign>;

const change = (actor: Actor, promotionId: string, work: (campaign: Campaign, session: ClientSession) => Promise<string | null>) =>
  prepareCoupons().then(() =>
    withAudit(actor, async (session): Promise<Entry | null> => {
      const campaign = await CouponCampaign.findOne({ promotionId: { $eq: promotionId } }).session(session);
      if (!campaign) throw new HttpError(404, "No coupons here");
      const field = await work(campaign, session);
      return field ? { action: "update", entityType: "coupons", entityId: campaign._id, entityName: campaign.title.uz, fields: [field] } : null;
    }),
  );

export const setGiving = (actor: Actor, promotionId: string, on: boolean) =>
  change(actor, promotionId, async (campaign, session) => {
    const status = on ? "active" : "paused";
    if (campaign.status === "cancelled" || campaign.status === status) return null;
    campaign.status = status;
    await campaign.save({ session });
    return on ? "couponsResumed" : "couponsPaused";
  });

// The end of the campaign: no new coupons, and the unused ones stop working. The used ones stay for the reports.
export const cancelCampaign = (actor: Actor, promotionId: string) =>
  change(actor, promotionId, async (campaign, session) => {
    if (campaign.status === "cancelled") return null;
    campaign.status = "cancelled";
    await campaign.save({ session });
    await Coupon.updateMany({ campaignId: campaign._id, status: "active" }, { $set: { status: "cancelled" } }, { session });
    return "couponsCancelled";
  });

// One coupon of this campaign by its code (without the changing digits).
export async function findCoupon(campaignId: Types.ObjectId, code: string, now = new Date()) {
  const coupon = await Coupon.findOne({ campaignId, code: { $eq: code } }).lean();
  return coupon && { ...coupon, state: stateOf(coupon, now) };
}

const ofCampaign = async (campaign: Campaign, couponId: string, session: ClientSession) => {
  if (!(await Coupon.exists({ _id: couponId, campaignId: campaign._id }).session(session))) throw new HttpError(404, "No such coupon");
};

export const undoByAdmin = (actor: Actor, promotionId: string, couponId: string, now = new Date()) =>
  change(actor, promotionId, async (campaign, session) => {
    await ofCampaign(campaign, couponId, session);
    return (await undoCoupon("admin", couponId, now, session)) ? "couponUndone" : null;
  });

export const cancelOne = (actor: Actor, promotionId: string, couponId: string) =>
  change(actor, promotionId, async (campaign, session) => {
    await ofCampaign(campaign, couponId, session);
    const { modifiedCount } = await Coupon.updateOne({ _id: couponId, status: "active" }, { $set: { status: "cancelled" } }, { session });
    return modifiedCount ? "couponCancelled" : null;
  });
