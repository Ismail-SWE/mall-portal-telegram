import { model, Schema } from "mongoose";

// How often things happened on one Tashkent day: only sums, never who did it. One record for each day, channel, language and kind
// of device, so a day has at most 14 of them. The groups of numbers are described in src/lib/statTally.ts.
const sums = { type: Schema.Types.Mixed, default: undefined };
const statDaySchema = new Schema(
  {
    // "2026-12-28|site|uz|phone"
    _id: { type: String, required: true },
    day: { type: String, required: true, index: true },
    channel: { type: String, required: true, enum: ["site", "miniapp", "bot"] },
    lang: { type: String, required: true, enum: ["uz", "ru"] },
    device: { type: String, required: true, enum: ["phone", "tablet", "desktop", "none"] },
    // 13 months after the day: MongoDB deletes the record by itself.
    expiresAt: { type: Date, required: true, expires: 0 },
    n: sums,
    // The main numbers again for each hour: h.17.visits. Today is compared with the same hours of yesterday.
    h: sums,
    pages: sums,
    bot: sums,
    stores: sums,
    categories: sums,
    promotions: sums,
    // The answers to the first question on the home page.
    aims: sums,
    pairs: sums,
    sets: sums,
  },
  // Not made at every start of the server but before the first event (statsService.ts): while counting is off, the database stays as it is.
  { versionKey: false, autoCreate: false, autoIndex: false },
);

export const StatDay = model("StatDay", statDaySchema, "statDays");
