import { model, Schema } from "mongoose";
import { i18n } from "./shared.js";

const zoneSchema = new Schema(
  { zoneId: { type: String, required: true }, label: { type: String, required: true } },
  { _id: false },
);

const floorSchema = new Schema(
  {
    number: { type: Number, required: true, unique: true },
    name: { type: i18n, required: true },
    // Picked from a fixed list, so user text can never become a file path.
    svgKey: { type: String, required: true, enum: ["floor-1", "floor-2"] },
    zones: { type: [zoneSchema], required: true },
  },
  { timestamps: true },
);

export const Floor = model("Floor", floorSchema);
