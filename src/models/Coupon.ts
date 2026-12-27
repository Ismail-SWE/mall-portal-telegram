import { model, Schema } from "mongoose";

// One coupon = one record, so the reports cannot count it twice. It does not say whose it is (CouponHolder.ts).
const couponSchema = new Schema(
  {
    code: { type: String, required: true, unique: true },
    // The changing digits beside the code are made from it (src/lib/couponCode.ts). Only the owner's page gets it.
    key: { type: String, select: false },
    campaignId: { type: Schema.Types.ObjectId, ref: "CouponCampaign", required: true },
    // Copied from the campaign, so that using a coupon is one update of one record. Empty: works in every store.
    storeId: { type: Schema.Types.ObjectId, ref: "Store" },
    // "Expired" is not written here: it follows from expiresAt.
    status: { type: String, enum: ["active", "used", "cancelled"], default: "active", required: true },
    channel: { type: String, enum: ["miniapp", "bot"], required: true },
    lang: { type: String, enum: ["uz", "ru"], required: true },
    // false: the person refused the statistics. In the totals of the shop, not in the way from a view to the till.
    counted: { type: Boolean, required: true },
    issuedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    // MongoDB deletes the record by itself, 13 months after the last day.
    purgeAt: { type: Date, required: true, expires: 0 },
    // "op" is the number of the request: the same one sent again gets the same answer.
    used: {
      type: new Schema(
        {
          at: { type: Date, required: true },
          storeId: { type: Schema.Types.ObjectId, required: true },
          cashierId: { type: Schema.Types.ObjectId, required: true },
          op: { type: String, required: true },
        },
        { _id: false },
      ),
    },
    // Uses that were taken back. "op" stays, so that a late repeat of that request does not use the coupon again.
    undone: {
      type: [
        new Schema(
          {
            at: { type: Date, required: true },
            by: { type: String, enum: ["cashier", "admin"], required: true },
            usedAt: { type: Date, required: true },
            cashierId: { type: Schema.Types.ObjectId, required: true },
            op: { type: String, required: true },
          },
          { _id: false },
        ),
      ],
      default: undefined,
    },
  },
  { versionKey: false, autoCreate: false, autoIndex: false },
);

// The reports: what was given in a period, and what was used in it.
couponSchema.index({ campaignId: 1, issuedAt: 1 });
couponSchema.index({ "used.at": 1 }, { sparse: true });
// The history of a cashier, newest first.
couponSchema.index({ "used.cashierId": 1, "used.at": -1 }, { sparse: true });

export const Coupon = model("Coupon", couponSchema, "coupons");
