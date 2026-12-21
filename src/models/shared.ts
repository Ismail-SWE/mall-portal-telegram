import { Schema } from "mongoose";

// Every text that shoppers see is stored in both languages.
export const i18n = new Schema(
  { uz: { type: String, required: true, trim: true }, ru: { type: String, required: true, trim: true } },
  { _id: false },
);
