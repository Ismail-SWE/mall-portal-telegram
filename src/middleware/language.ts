import type { RequestHandler } from "express";
import { type Lang, messages } from "../i18n/index.js";

// Runs before every route, so error pages know the language too. Anything except /ru is Uzbek.
export const setLanguage: RequestHandler = (req, res, next) => {
  const lang: Lang = /^\/ru(\/|$)/i.test(req.path) ? "ru" : "uz";
  res.locals.lang = lang;
  res.locals.t = messages[lang];
  next();
};
