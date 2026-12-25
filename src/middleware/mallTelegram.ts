import type { RequestHandler } from "express";
import { findMall } from "../services/mallService.js";

// The robot stands on every shopper page and offers the bot first (views/partials/helper.hbs).
// The address comes from the mall settings, as on the "about" page, so there is one place to change it.
export const mallTelegram: RequestHandler = async (_req, res, next) => {
  res.locals.mallTelegram = (await findMall())?.telegramUrl;
  next();
};
