import { model, Schema } from "mongoose";
import { i18n } from "./shared.js";

const categorySchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: i18n, required: true },
    order: { type: Number, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Category = model("Category", categorySchema);
