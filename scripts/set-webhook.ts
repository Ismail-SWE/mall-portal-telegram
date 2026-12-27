// Tells Telegram where to send the live bot's messages, the list of its commands and what its menu button opens.
// Run it after a release that changed one of them.
// Usage: npx tsx --env-file=.env.live scripts/set-webhook.ts
import { Api, GrammyError } from "grammy";
import { UPDATES } from "../src/bot/bot.js";
import { botConfig, couponsMode, webhookSecret } from "../src/config/env.js";
import { messages } from "../src/i18n/index.js";

const config = botConfig();
const secret = webhookSecret();
if (!config || !secret) {
  console.error("BOT_TOKEN, PUBLIC_BASE_URL (https) and BOT_WEBHOOK_SECRET (32+ characters) are required.");
  process.exit(1);
}

try {
  const api = new Api(config.token);
  const me = await api.getMe();
  await api.setWebhook(`${config.baseUrl}/bot/webhook`, {
    secret_token: secret,
    allowed_updates: [...UPDATES],
  });
  // Telegram shows the Russian names to those whose Telegram is in Russian, and the first list to everybody else.
  const commands = (lang: "uz" | "ru") => Object.entries(messages[lang].bot.commands)
    // Only while the bot answers it (COUPONS in the .env file of the live site).
    .filter(([command]) => command !== "coupons" || couponsMode() !== "off")
    .map(([command, description]) => ({ command, description }));
  await api.setMyCommands(commands("uz"));
  await api.setMyCommands(commands("ru"), { language_code: "ru" });
  // "/" sends each visitor to the language of the phone.
  await api.setChatMenuButton({ menu_button: { type: "web_app", text: "Mohir Mall", web_app: { url: `${config.baseUrl}/` } } });
  const info = await api.getWebhookInfo();
  console.log(`Bot: @${me.username}`);
  console.log(`Webhook: ${info.url}`);
  console.log(`Waiting updates: ${info.pending_update_count}`);
  console.log(`Last error: ${info.last_error_message ?? "none"}`);
} catch (error) {
  // Other errors may contain the request address with the token, so only their type is shown.
  console.error("Failed:", error instanceof GrammyError ? error.description : (error as Error).name);
  process.exitCode = 1;
}
