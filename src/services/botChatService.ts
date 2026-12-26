import { requireDb } from "../db.js";
import type { Lang } from "../i18n/index.js";
import { BotChat } from "../models/index.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// The language chosen in this chat, or null. Also marks the chat as active, at most once a day: MongoDB forgets
// a chat 180 days after this mark, and a write for each message would be too many.
export async function findChatLanguage(chatId: number, now = new Date()): Promise<Lang | null> {
  await requireDb();
  const chat = await BotChat.findOne({ chatId }).select("lang lastActiveAt").lean();
  if (!chat) return null;
  if (now.getTime() - chat.lastActiveAt.getTime() > DAY_MS) {
    // Only an existing record: /delete at the same moment must not be undone.
    await BotChat.updateOne({ chatId }, { $set: { lastActiveAt: now } });
  }
  return chat.lang;
}

// The only place that creates a record. Repeating it changes nothing, so Telegram may send the same tap twice.
export async function saveChatLanguage(chatId: number, lang: Lang, now = new Date()): Promise<void> {
  await requireDb();
  await BotChat.updateOne({ chatId }, { $set: { lang, lastActiveAt: now } }, { upsert: true, runValidators: true });
}

export async function forgetChat(chatId: number): Promise<void> {
  await requireDb();
  await BotChat.deleteOne({ chatId });
}
