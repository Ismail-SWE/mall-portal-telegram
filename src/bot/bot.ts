import { Bot, type BotConfig, type Context, InlineKeyboard } from "grammy";
import { messages } from "../i18n/index.js";

// What the bot does. The same bot is used by the webhook (live) and by long polling (local).
export function createBot(token: string, baseUrl: string, config?: BotConfig<Context>) {
  const bot = new Bot(token, config);

  // A failed reply (for example, the user blocked the bot) must not make Telegram resend forever.
  const safe = bot.errorBoundary((failure) => {
    const error = failure.error;
    // Only the error type: a network error message can contain the request address with the token.
    console.error("Bot handler failed:", error instanceof Error ? error.name : "unknown error");
  });

  // web_app buttons work only in private chats.
  safe.chatType("private").command("start", async (ctx) => {
    const lang = ctx.from.language_code === "ru" ? "ru" : "uz";
    const text = messages[lang].bot;
    await ctx.reply(text.welcome, {
      reply_markup: new InlineKeyboard().webApp(text.openStore, `${baseUrl}/${lang}/stores/sarbon`),
    });
  });

  return bot;
}
