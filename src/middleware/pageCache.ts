import type { RequestHandler, Response } from "express";

// How long Vercel's servers near the visitor may keep a page, in seconds. For the first minute they answer by themselves.
// After that, for a day, a visitor still gets the kept page at once, and a new one is fetched behind the scenes.
const FRESH = 60;
const STALE = 24 * 60 * 60;
const HEADER = "Vercel-CDN-Cache-Control";

// Only Vercel reads this header and it does not pass it on: browsers and Telegram still ask each time.
// Every visitor sees the same shopper pages, so one copy is right for all. A text search is different each time and is counted, so it is not kept.
export const keepPage: RequestHandler = (req, res, next) => {
  if (req.query.q === undefined) res.set(HEADER, `max-age=${FRESH}, stale-while-revalidate=${STALE}`);
  next();
};

// For error pages: a wrong answer must not stay for the next visitors.
export function doNotKeep(res: Response): void {
  res.removeHeader(HEADER);
  res.set("Cache-Control", "no-store");
}
