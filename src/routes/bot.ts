import { createHash, timingSafeEqual } from "node:crypto";
import express, { Router, type RequestHandler } from "express";
import { type Bot, type BotConfig, type Context, webhookCallback } from "grammy";
import { createBot } from "../bot/bot.js";
import { botConfig, webhookSecret } from "../config/env.js";
import { HttpError } from "../lib/httpError.js";

// Compares hashes, so the time taken says nothing about the secret.
function sameText(a: string, b: string): boolean {
  const hash = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hash(a), hash(b));
}

// Runs before the body is read: a stranger cannot make us parse anything.
const onlyTelegram: RequestHandler = (req, res, next) => {
  const secret = webhookSecret();
  if (!secret || !botConfig()) return void res.sendStatus(503);
  if (!sameText(req.get("X-Telegram-Bot-Api-Secret-Token") ?? "", secret)) return void res.sendStatus(401);
  next();
};

type MakeBot = (token: string, baseUrl: string, config?: BotConfig<Context>) => Bot;

// Calls to Telegram must give up before grammY's own 10 second webhook limit.
async function startWebhook(makeBot: MakeBot): Promise<RequestHandler> {
  const config = botConfig()!;
  const bot = makeBot(config.token, config.baseUrl, { client: { timeoutSeconds: 8 } });
  // Without a limit grammY would retry for as long as Telegram is unreachable.
  await bot.init(AbortSignal.timeout(5000) as Parameters<Bot["init"]>[0]);
  return webhookCallback(bot, "express") as RequestHandler;
}

export function botRouter(makeBot: MakeBot = createBot) {
  const router = Router();
  let handle: RequestHandler | null = null;

  router.post("/bot/webhook", onlyTelegram, express.json({ limit: "100kb" }), async (req, res, next) => {
    if (typeof req.body?.update_id !== "number") throw new HttpError(400, "Not a Telegram update");
    try {
      handle ??= await startWebhook(makeBot);
      await handle(req, res, next);
    } catch (error) {
      // Only the error type: the full error can contain the request address with the token.
      console.error("Webhook failed:", error instanceof Error ? error.name : "unknown error");
      if (!res.headersSent) res.sendStatus(503);
    }
  });

  return router;
}
