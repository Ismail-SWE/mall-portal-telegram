import type { RequestHandler, Response } from "express";
import { PAGES_TAG } from "../services/pageCache.js";

// How long Vercel's servers near the visitor may keep a page, in seconds. For the first minute they answer by themselves.
// After that, for a day, a visitor still gets the kept page at once, and a new one is fetched behind the scenes.
const FRESH = 60;
const STALE = 24 * 60 * 60;
const HEADER = "Vercel-CDN-Cache-Control";
// The mark by which the admin panel deletes the kept pages after a change.
const TAG_HEADER = "Vercel-Cache-Tag";

// Only Vercel reads this header and it does not pass it on: browsers and Telegram still ask each time.
// Every visitor sees the same shopper pages, so one copy is right for all. A text search is different each time and is counted, so it is not kept.
export const keepPage: RequestHandler = (req, res, next) => {
  if (req.query.q === undefined) res.set(HEADER, `max-age=${FRESH}, stale-while-revalidate=${STALE}`).set(TAG_HEADER, PAGES_TAG);
  next();
};

// The map says where to walk, so it is never shown a day late: after a minute Vercel asks us again and the visitor waits
// for the new answer. The price is a slower first opening after a quiet time.
export const keepMinute: RequestHandler = (_req, res, next) => {
  res.set(HEADER, `max-age=${FRESH}`).set(TAG_HEADER, PAGES_TAG);
  next();
};

// For error pages: a wrong answer must not stay for the next visitors.
export function doNotKeep(res: Response): void {
  res.removeHeader(HEADER);
  res.removeHeader(TAG_HEADER);
  res.set("Cache-Control", "no-store");
}
