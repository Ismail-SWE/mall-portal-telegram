import { model, Schema } from "mongoose";

// Only what the bot needs to remember the language. No names, phones or message texts.
const botChatSchema = new Schema(
  {
    chatId: { type: Number, required: true, unique: true },
    lang: { type: String, enum: ["uz", "ru"], required: true },
    // MongoDB deletes the record 180 days after the last activity.
    lastActiveAt: { type: Date, required: true, default: Date.now, expires: 180 * 24 * 60 * 60 },
  },
  { timestamps: true },
);

export const BotChat = model("BotChat", botChatSchema, "botChats");
