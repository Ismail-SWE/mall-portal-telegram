import { model, Schema } from "mongoose";
import { i18n } from "./shared.js";

// These links go into the page, so an address like "javascript:..." must not be saved.
export const MAP_URL = /^https:\/\/(yandex\.(uz|ru)|maps\.google\.com|(www\.)?google\.com\/maps)([/?]|$)/;

const mallSettingsSchema = new Schema(
  {
    name: { type: i18n, required: true },
    about: { type: i18n, required: true },
    address: { type: i18n, required: true },
    workingHours: { type: i18n, required: true },
    phone: { type: String, match: /^\+998\d{9}$/ },
    telegramUrl: { type: String, match: /^https:\/\/t\.me\/\w+$/ },
    mapUrl: { type: String, match: MAP_URL },
    heroImageUrl: String,
  },
  { timestamps: true },
);

export const MallSettings = model("MallSettings", mallSettingsSchema, "mallSettings");
