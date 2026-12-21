// Tells Telegram where to send the live bot's messages.
// Usage: npx tsx --env-file=.env.live scripts/set-webhook.ts
import { Api, GrammyError } from "grammy";
import { botConfig, webhookSecret } from "../src/config/env.js";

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
    allowed_updates: ["message"],
  });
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
