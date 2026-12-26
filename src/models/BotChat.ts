import { model, Schema } from "mongoose";

// Only what the bot needs to remember the language. No names, phones or message texts,
// and not even the time of the first visit: so no timestamps and no version field of Mongoose.
const botChatSchema = new Schema(
  {
    chatId: { type: Number, required: true, unique: true },
    lang: { type: String, enum: ["uz", "ru"], required: true },
    // "Do not count me": written only after the visitor asked for it.
    noStats: { type: Boolean },
    // MongoDB deletes the record 180 days after the last activity.
    lastActiveAt: { type: Date, required: true, default: Date.now, expires: 180 * 24 * 60 * 60 },
  },
  { versionKey: false },
);

export const BotChat = model("BotChat", botChatSchema, "botChats");
