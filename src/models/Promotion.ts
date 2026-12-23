import { model, Schema } from "mongoose";
import { i18n } from "./shared.js";

const promotionSchema = new Schema(
  {
    type: { type: String, required: true, enum: ["mall", "store"] },
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: function (this: { type?: string }) {
        return this.type === "store";
      },
    },
    title: { type: i18n, required: true },
    terms: { type: i18n, required: true },
    imageUrl: String,
    // Only for the badge ("−20%"). Empty when the offer is not a plain percentage.
    discountPercent: { type: Number, min: 1, max: 90, validate: { validator: Number.isInteger, message: "must be a whole number" } },
    startsAt: { type: Date, required: true },
    // Exclusive: 00:00 Tashkent of the day after the last day.
    endsAt: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Promotion = model("Promotion", promotionSchema);
