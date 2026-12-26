import { requireDb } from "../db.js";
import type { Lang } from "../i18n/index.js";
import { BotChat } from "../models/index.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// What was chosen in this chat, or null. Also marks the chat as active, at most once a day: MongoDB forgets
// a chat 180 days after this mark, and a write for each message would be too many.
export async function findChat(chatId: number, now = new Date()): Promise<{ lang: Lang; noStats: boolean } | null> {
  await requireDb();
  const chat = await BotChat.findOne({ chatId }).select("lang noStats lastActiveAt").lean();
  if (!chat) return null;
  if (now.getTime() - chat.lastActiveAt.getTime() > DAY_MS) {
    // Only an existing record: /delete at the same moment must not be undone.
    await BotChat.updateOne({ chatId }, { $set: { lastActiveAt: now } });
  }
  return { lang: chat.lang, noStats: chat.noStats ?? false };
}

// This and the next one are the only places that create a record. Repeating them changes nothing, so Telegram may send the same tap twice.
export async function saveChatLanguage(chatId: number, lang: Lang, now = new Date()): Promise<void> {
  await requireDb();
  await BotChat.updateOne({ chatId }, { $set: { lang, lastActiveAt: now } }, { upsert: true, runValidators: true });
}

// Taking part in the statistics is the usual case and leaves no mark. The record needs a language, so the one of the chat is kept with it.
export async function saveChatStats(chatId: number, count: boolean, lang: Lang, now = new Date()): Promise<void> {
  await requireDb();
  if (count) await BotChat.updateOne({ chatId }, { $unset: { noStats: 1 } });
  else await BotChat.updateOne({ chatId }, { $set: { noStats: true, lastActiveAt: now }, $setOnInsert: { lang } }, { upsert: true, runValidators: true });
}

export async function forgetChat(chatId: number): Promise<void> {
  await requireDb();
  await BotChat.deleteOne({ chatId });
}
