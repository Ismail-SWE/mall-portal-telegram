import { model, Schema } from "mongoose";
import { i18n } from "./shared.js";

const mallSettingsSchema = new Schema(
  {
    name: { type: i18n, required: true },
    about: { type: i18n, required: true },
    address: { type: i18n, required: true },
    workingHours: { type: i18n, required: true },
    phone: { type: String, match: /^\+998\d{9}$/ },
    telegramUrl: { type: String, match: /^https:\/\/t\.me\/\w+$/ },
    // These links go into the page, so an address like "javascript:..." must not be saved.
    mapUrl: { type: String, match: /^https:\/\/(yandex\.(uz|ru)|maps\.google\.com|(www\.)?google\.com\/maps)([/?]|$)/ },
    heroImageUrl: String,
  },
  { timestamps: true },
);

export const MallSettings = model("MallSettings", mallSettingsSchema, "mallSettings");
