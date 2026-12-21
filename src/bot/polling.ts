// Local testing with the development bot: the bot asks Telegram for new messages.
// Usage: npm run bot:dev
import { existsSync } from "node:fs";
import { GrammyError } from "grammy";
import { botConfig } from "../config/env.js";
import { createBot } from "./bot.js";

if (existsSync(".env")) process.loadEnvFile(".env");

const config = botConfig();
if (!config) {
  console.error("Set BOT_TOKEN (development bot) and PUBLIC_BASE_URL (https) in .env");
  process.exit(1);
}

const bot = createBot(config.token, config.baseUrl);

try {
  // Polling removes a webhook, so never start on a bot that has one: it is probably the live bot.
  const { url } = await bot.api.getWebhookInfo();
  if (url) throw new Error("This bot has a webhook. Use the development bot token in .env, not the live one.");
  await bot.start({ onStart: (me) => console.log(`Listening as @${me.username}. Stop with Ctrl + C.`) });
} catch (error) {
  // Network errors can contain the request address with the token, so only their type is shown.
  const known = error instanceof GrammyError ? error.description : (error as Error).name;
  console.error("Bot stopped:", error instanceof Error && error.name === "Error" ? error.message : known);
  process.exit(1);
}
