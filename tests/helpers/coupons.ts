import type { Types } from "mongoose";
import { pinAt } from "../../src/lib/couponCode.js";
import { Coupon, CouponCampaign, Promotion, Store } from "../../src/models/index.js";
import { checkCoupon, claimCoupon, type Person, prepareCoupons } from "../../src/services/couponService.js";

export const DAY = 24 * 60 * 60 * 1000;

export function switchCoupons(mode: "on" | "redeem" | "off" = "on") {
  process.env.COUPONS = mode;
  process.env.COUPON_SECRET = "k".repeat(40);
}

export const person = (telegramId: number, changes: Partial<Person> = {}): Person => ({ telegramId, channel: "miniapp", lang: "uz", counted: true, ...changes });

// A running promotion of a store ("" = the whole mall) with coupons.
export async function newCampaign({ store = "nike", limit = 100, days = 7 } = {}) {
  await prepareCoupons();
  const owner = store ? await Store.findOne({ slug: store }).orFail() : null;
  const now = Date.now();
  const text = { title: { uz: "Sinov 20%", ru: "Тест 20%" }, terms: { uz: "Hammasiga", ru: "На всё" }, discountPercent: 20, storeId: owner?._id };
  const promotion = await Promotion.create({ ...text, type: owner ? "store" : "mall", startsAt: new Date(now - DAY), endsAt: new Date(now + days * DAY) });
  const campaign = await CouponCampaign.create({ ...text, storeName: owner?.name, promotionId: promotion._id, limit, useUntil: promotion.endsAt });
  return { promotion, campaign, id: String(promotion._id), storeId: owner?._id as Types.ObjectId };
}

export async function claimed(promotionId: string, telegramId: number, changes: Partial<Person> = {}) {
  const claim = await claimCoupon(promotionId, person(telegramId, changes));
  if (!("couponId" in claim)) throw new Error(`No coupon: ${claim.result}`);
  return Coupon.findById(claim.couponId).select("+key").orFail();
}

export const livePin = (coupon: { key?: string | null }, at = Date.now()) => pinAt(coupon.key!, at);

// What the cashier gets after scanning a living coupon.
export async function ticketFor(till: Parameters<typeof checkCoupon>[0], coupon: { code: string; key?: string | null }) {
  const checked = await checkCoupon(till, coupon.code, livePin(coupon));
  if (!checked.ok) throw new Error(`Refused: ${checked.why}`);
  return checked.ticket;
}
