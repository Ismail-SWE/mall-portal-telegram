import type { CookieOptions, Request, RequestHandler, Response } from "express";
import { adminSecrets } from "../config/env.js";
import { type Lang, messages } from "../i18n/index.js";
import { HttpError } from "../lib/httpError.js";
import { readCookie } from "../lib/readCookie.js";
import { findCashier, SHIFT_HOURS } from "../services/cashierService.js";
import { formToken, isLocal, securityHeaders } from "./adminSession.js";

const COOKIE = "mm_cashier";
const LANGUAGE = "mm_cashier_lang";

// Sent only to /cashier: the admin panel never sees it.
const cookieOptions = (req: Request): CookieOptions => ({ httpOnly: true, secure: !isLocal(req), sameSite: "strict", path: "/cashier" });

export const setCashierCookie = (req: Request, res: Response, token: string) => res.cookie(COOKIE, token, { ...cookieOptions(req), maxAge: SHIFT_HOURS * 60 * 60 * 1000 });
export const clearCashierCookie = (req: Request, res: Response) => res.clearCookie(COOKIE, cookieOptions(req));
export const setCashierLanguage = (req: Request, res: Response, lang: Lang) => res.cookie(LANGUAGE, lang, { ...cookieOptions(req), maxAge: 365 * 24 * 60 * 60 * 1000 });

export const cashierArea: RequestHandler[] = [
  (req, res, next) => {
    const lang: Lang = readCookie(req, LANGUAGE) === "ru" ? "ru" : "uz";
    Object.assign(res.locals, { cashierArea: true, lang, otherLang: lang === "uz" ? "ru" : "uz", t: messages[lang] });
    // Only this page may use the camera.
    res.set("Cache-Control", "no-store").set("X-Robots-Tag", "noindex").set("Permissions-Policy", "camera=(self)");
    next();
  },
  securityHeaders,
  (_req, _res, next) => next(adminSecrets() ? undefined : new HttpError(503, "Secrets are not configured")),
];

export const readCashier: RequestHandler = async (req, res, next) => {
  const token = readCookie(req, COOKIE);
  const session = token ? await findCashier(token, adminSecrets()!.jwt) : null;
  if (session) {
    res.locals.cashier = session.cashier;
    res.locals.csrf = formToken(session.id);
  }
  next();
};

export const requireCashier: RequestHandler = (req, res, next) => {
  if (res.locals.cashier) return next();
  if (req.method === "GET" || req.method === "HEAD") return res.redirect(302, "/cashier/login");
  next(new HttpError(401, "Not logged in"));
};

type Session = NonNullable<Awaited<ReturnType<typeof findCashier>>>;
export const cashierOf = (res: Response) => res.locals.cashier as Session["cashier"];
