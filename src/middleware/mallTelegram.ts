import type { RequestHandler } from "express";
import { findMall } from "../services/mallService.js";

// The robot stands on every shopper page and offers the bot first (views/partials/helper.hbs).
// The address comes from the mall settings, as on the "about" page, so there is one place to change it.
export const mallTelegram: RequestHandler = async (_req, res, next) => {
  // Kept whole for the map page, so that it does not ask the database for it again.
  res.locals.mallRecord = await findMall();
  res.locals.mallTelegram = res.locals.mallRecord?.telegramUrl;
  next();
};
