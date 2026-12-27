import { model, Schema } from "mongoose";
import { i18n } from "./shared.js";

// The coupons of one promotion. It keeps its own copy of what was promised: the customer's coupon stays the same when the promotion
// or the store is changed, hidden or deleted, also by an older version of the site after a rollback.
const couponCampaignSchema = new Schema(
  {
    promotionId: { type: Schema.Types.ObjectId, ref: "Promotion", required: true, unique: true },
    // Empty: a promotion of the whole mall, its coupons work in every store.
    storeId: { type: Schema.Types.ObjectId, ref: "Store" },
    storeName: { type: i18n },
    title: { type: i18n, required: true },
    terms: { type: i18n, required: true },
    discountPercent: { type: Number, min: 1, max: 90 },
    // What the customer must know besides the terms of the promotion: "one purchase, not with other discounts".
    rules: { type: i18n },
    limit: { type: Number, required: true, min: 1 },
    // Raised in the same transaction that gives a coupon, so it can never pass the limit.
    issued: { type: Number, required: true, default: 0 },
    // Exclusive, like the end of a promotion: 00:00 Tashkent of the day after the last day.
    useUntil: { type: Date, required: true },
    status: { type: String, enum: ["active", "paused", "cancelled"], default: "active", required: true },
  },
  // Not made at every start of the server but before the first use (couponService.ts): while coupons are off, the database stays as it is.
  { timestamps: true, autoCreate: false, autoIndex: false },
);

export const CouponCampaign = model("CouponCampaign", couponCampaignSchema, "couponCampaigns");
