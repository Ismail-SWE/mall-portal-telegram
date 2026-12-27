import { model, Schema } from "mongoose";

// "Somebody has a coupon of this campaign already." The name of the record is made from the campaign and the Telegram number with our
// secret (couponService.ts): the same person always gives the same name, so the database itself allows only one, and the number
// itself is written nowhere.
const couponHolderSchema = new Schema(
  {
    _id: { type: String, required: true },
    campaignId: { type: Schema.Types.ObjectId, required: true, index: true },
    // Taken away by /delete: then nothing leads from the person to the coupon.
    couponId: { type: Schema.Types.ObjectId },
    // 30 days after the last day of the campaign MongoDB deletes the record by itself.
    purgeAt: { type: Date, required: true, expires: 0 },
  },
  { versionKey: false, autoCreate: false, autoIndex: false },
);

export const CouponHolder = model("CouponHolder", couponHolderSchema, "couponHolders");
