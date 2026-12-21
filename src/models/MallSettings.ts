import { model, Schema } from "mongoose";
import { i18n } from "./shared.js";

const mallSettingsSchema = new Schema(
  {
    name: { type: i18n, required: true },
    about: { type: i18n, required: true },
    address: { type: i18n, required: true },
    workingHours: { type: i18n, required: true },
    phone: { type: String, match: /^\+998\d{9}$/ },
    telegramUrl: String,
    mapUrl: String,
    heroImageUrl: String,
  },
  { timestamps: true },
);

export const MallSettings = model("MallSettings", mallSettingsSchema, "mallSettings");
