import type { RequestHandler, Response } from "express";
import { z } from "zod";
import { HttpError } from "../lib/httpError.js";
import { NO_STATS } from "../middleware/stats.js";
import { countEvents } from "../services/statsService.js";
import { statBatch } from "../validators/statBatch.js";

// The browser does not wait for this answer (sendBeacon), so the page is not slower while the database works.
export const takeParcel: RequestHandler = async (req, res) => {
  const parcel = statBatch.safeParse(req.body);
  if (!parcel.success) throw new HttpError(400, "Not a parcel of events");
  const { id, events, ...source } = parcel.data;
  try {
    await countEvents(`web:${id}`, source, events);
  } catch (error) {
    // Only the type: the message can contain the address of the database.
    console.error("Events were not counted:", error instanceof Error ? error.name : "unknown error");
    throw new HttpError(503, "Events were not counted");
  }
  res.sendStatus(204);
};

const choice = z.strictObject({ count: z.boolean() });
// Browsers keep no cookie longer than 400 days.
const LONGEST_MS = 400 * 24 * 60 * 60 * 1000;

export function rememberChoice(res: Response, count: boolean): void {
  // Telegram in a browser shows the Mini App in a frame, where browsers drop an ordinary cookie: it has to be "none" and "partitioned".
  // Those need https, which localhost does not have.
  const options = process.env.VERCEL ? ({ path: "/", sameSite: "none", secure: true, partitioned: true } as const) : ({ path: "/", sameSite: "lax" } as const);
  if (count) res.clearCookie(NO_STATS, options);
  else res.cookie(NO_STATS, "1", { ...options, maxAge: LONGEST_MS });
}

export const chooseStats: RequestHandler = (req, res) => {
  const chosen = choice.safeParse(req.body);
  if (!chosen.success) throw new HttpError(400, "Not a choice");
  rememberChoice(res, chosen.data.count);
  res.sendStatus(204);
};
