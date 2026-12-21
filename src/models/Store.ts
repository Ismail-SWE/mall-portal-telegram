import { model, Schema } from "mongoose";
import { i18n } from "./shared.js";

const storeSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, immutable: true },
    name: { type: i18n, required: true },
    description: { type: i18n, required: true },
    // Empty means "same as the mall".
    workingHours: { type: i18n },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    floorId: { type: Schema.Types.ObjectId, ref: "Floor", required: true },
    zoneId: { type: String, required: true },
    keywords: { type: [String], default: [] },
    phone: { type: String, match: /^\+998\d{9}$/ },
    telegramUrl: { type: String, match: /^https:\/\/t\.me\/\w+$/ },
    logoUrl: String,
    imageUrl: String,
    isActive: { type: Boolean, default: true },
    searchText: { type: String, required: true },
    searchKey: { type: String, required: true },
  },
  { timestamps: true },
);

// The database itself guarantees one active store per zone.
storeSchema.index({ floorId: 1, zoneId: 1 }, { unique: true, partialFilterExpression: { isActive: true } });

export const Store = model("Store", storeSchema);
