import type { RequestHandler, Response } from "express";
import { botConfig } from "../config/env.js";
import { HttpError } from "../lib/httpError.js";
import { readInitData } from "../lib/telegramAuth.js";
import { limitPerson } from "./rateLimit.js";

// Reads "Authorization: tma <text signed by Telegram>". In a header and not in the address: addresses are written into logs.
export const telegramPerson: RequestHandler = async (req, res, next) => {
  const bot = botConfig();
  if (!bot) throw new HttpError(503, "The bot is not configured");
  const sent = /^tma (.+)$/.exec(req.get("Authorization") ?? "")?.[1] ?? "";
  const person = readInitData(sent, bot.token);
  // "old": the page asks the visitor to open it from the bot again.
  if (!person.ok) return void res.status(401).json({ error: person.why });
  await limitPerson(res, person.telegramId);
  res.locals.telegramId = person.telegramId;
  next();
};

export const personOf = (res: Response) => res.locals.telegramId as number;
