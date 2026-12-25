import express, { Router, type RequestHandler } from "express";
import { type Bot, type BotConfig, webhookCallback } from "grammy";
import { type BotContext, createBot } from "../bot/bot.js";
import { botConfig, webhookSecret } from "../config/env.js";
import { HttpError } from "../lib/httpError.js";
import { sameText } from "../lib/sameText.js";

// Runs before the body is read: a stranger cannot make us parse anything.
const onlyTelegram: RequestHandler = (req, res, next) => {
  const secret = webhookSecret();
  if (!secret || !botConfig()) return void res.sendStatus(503);
  if (!sameText(req.get("X-Telegram-Bot-Api-Secret-Token") ?? "", secret)) return void res.sendStatus(401);
  next();
};

type MakeBot = (token: string, baseUrl: string, config?: BotConfig<BotContext>) => Bot<BotContext>;

// Calls to Telegram must give up before grammY's own 10 second webhook limit.
async function startWebhook(makeBot: MakeBot): Promise<RequestHandler> {
  const config = botConfig()!;
  const bot = makeBot(config.token, config.baseUrl, { client: { timeoutSeconds: 8 } });
  // Without a limit grammY would retry for as long as Telegram is unreachable.
  await bot.init(AbortSignal.timeout(5000) as Parameters<Bot["init"]>[0]);
  // An update that has begun counts as received, even when Telegram's own answers are slow: sent again,
  // it would show the visitor the same store twice, or bring back a language that was deleted in between.
  return webhookCallback(bot, "express", { onTimeout: "return" }) as RequestHandler;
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
