import { model, Schema } from "mongoose";

// The random number of a parcel of events that was counted already. It says nothing about the visitor or the events.
const statReceiptSchema = new Schema(
  {
    _id: { type: String, required: true },
    // Nobody sends a parcel again after two days.
    at: { type: Date, required: true, expires: 2 * 24 * 60 * 60 },
  },
  // Not made at every start of the server but before the first event (statsService.ts): while counting is off, the database stays as it is.
  { versionKey: false, autoCreate: false, autoIndex: false },
);

export const StatReceipt = model("StatReceipt", statReceiptSchema, "statReceipts");
