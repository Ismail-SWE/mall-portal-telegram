import type { RequestHandler } from "express";
import { HttpError } from "../lib/httpError.js";
import { readCookie } from "../lib/readCookie.js";

// "Do not count me". Set by the server: Safari deletes after 7 days what a script has written, but not this. Scripts may read it,
// so that public/js/stats.js does not even send. It holds no number of the visitor, everybody has the same "1".
export const NO_STATS = "mm_nostats";

// Browsers write Origin themselves with every POST, and a page of another site cannot change it. Compared with the address that was
// asked, so it works on localhost and on a preview too.
export const ownPageOnly: RequestHandler = (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method !== "POST") return next(new HttpError(404, "Not found"));
  const origin = req.get("Origin") ?? "";
  const same = URL.canParse(origin) && new URL(origin).host === req.get("Host");
  next(same ? undefined : new HttpError(403, "Wrong origin"));
};

// Programs that look at the pages for search engines and previews. Most of them do not send events at all.
// CUBOT is a make of phones.
const ROBOT = /(?<!cu)bot|crawl|spider|headless|lighthouse|preview/i;

export const wantsToCount: RequestHandler = (req, res, next) => {
  if (readCookie(req, NO_STATS) === "1" || ROBOT.test(req.get("User-Agent") ?? "")) return void res.sendStatus(204);
  next();
};
