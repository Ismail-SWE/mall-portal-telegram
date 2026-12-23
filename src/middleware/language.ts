import type { RequestHandler } from "express";
import { publicBaseUrl } from "../config/env.js";
import { type Lang, messages } from "../i18n/index.js";

// Runs before every route, so error pages know the language too. Anything except /ru is Uzbek.
export const setLanguage: RequestHandler = (req, res, next) => {
  const lang: Lang = /^\/ru(\/|$)/i.test(req.path) ? "ru" : "uz";
  const otherLang: Lang = lang === "uz" ? "ru" : "uz";
  const inLanguage = /^\/(uz|ru)(?=\/|\?|$)/i;

  res.locals.lang = lang;
  res.locals.t = messages[lang];

  // The same address in the other language, filters included.
  res.locals.otherLang = otherLang;
  res.locals.switchUrl = inLanguage.test(req.originalUrl)
    ? req.originalUrl.replace(inLanguage, `/${otherLang}`)
    : `/${otherLang}`;

  if (inLanguage.test(req.path)) {
    // Without the look-behind a path of thousands of slashes would keep the server busy (quadratic search).
    const page = req.path.replace(inLanguage, "").replace(/(?<!\/)\/+$/, "");
    res.locals.section = { [page.split("/")[1] ?? "home"]: true };

    // For search engines: one address per page, without filters. Never built from the Host header, which a visitor can fake.
    const base = publicBaseUrl();
    if (base) {
      const links = { uz: `${base}/uz${page}`, ru: `${base}/ru${page}` };
      res.locals.links = { ...links, canonical: links[lang], picture: `${base}/img/share.jpg` };
    }
  }
  next();
};
