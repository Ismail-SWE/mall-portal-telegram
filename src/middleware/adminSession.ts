import { createHmac } from "node:crypto";
import type { CookieOptions, Request, RequestHandler, Response } from "express";
import helmet from "helmet";
import { adminSecrets, publicBaseUrl } from "../config/env.js";
import { HttpError } from "../lib/httpError.js";
import { sameText } from "../lib/sameText.js";
import type { Actor } from "../services/auditService.js";
import { findSession, SESSION_HOURS } from "../services/adminService.js";

const COOKIE = "mm_admin";

// http://localhost on our own computer. Never on Vercel, whatever the request says about itself.
const isLocal = (req: Request) => !process.env.VERCEL && ["localhost", "127.0.0.1"].includes(req.hostname);

// The browser sends the cookie only to /admin, only from our own pages, and shows it to no script.
const cookieOptions = (req: Request): CookieOptions => ({ httpOnly: true, secure: !isLocal(req), sameSite: "strict", path: "/admin" });

export function setSessionCookie(req: Request, res: Response, token: string): void {
  res.cookie(COOKIE, token, { ...cookieOptions(req), maxAge: SESSION_HOURS * 60 * 60 * 1000 });
}

export function clearSessionCookie(req: Request, res: Response): void {
  res.clearCookie(COOKIE, cookieOptions(req));
}

function readCookie(req: Request): string | undefined {
  const pair = req.get("Cookie")?.split(";").find((part) => part.trim().startsWith(`${COOKIE}=`));
  return pair?.slice(pair.indexOf("=") + 1).trim();
}

const securityHeaders = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    // Only our own files, and no scripts written inside the page: injected text cannot run.
    directives: {
      defaultSrc: ["'none'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      imgSrc: ["'self'"],
      fontSrc: ["'self'"],
      // The lists are filtered without reloading the page (public/js/admin.js).
      connectSrc: ["'self'"],
      formAction: ["'self'"],
      baseUri: ["'none'"],
      frameAncestors: ["'none'"],
    },
  },
  // With helmet's own "no-referrer" the browser sends "Origin: null" with our forms, and checkOrigin refuses them.
  referrerPolicy: { policy: "same-origin" },
});

// First for every admin address: its own look for errors, nothing kept anywhere, closed without the secrets.
export const adminArea: RequestHandler[] = [
  (_req, res, next) => {
    res.locals.adminArea = true;
    res.set("Cache-Control", "no-store").set("X-Robots-Tag", "noindex");
    next();
  },
  securityHeaders,
  (_req, _res, next) => next(adminSecrets() ? undefined : new HttpError(503, "Admin secrets are not configured")),
];

// A form sent from another site is refused. Browsers write Origin themselves; a page cannot change it.
export const checkOrigin: RequestHandler = (req, _res, next) => {
  if (req.method === "GET" || req.method === "HEAD") return next();
  const base = publicBaseUrl();
  const allowed = [base && new URL(base).origin, isLocal(req) && `http://${req.get("Host")}`];
  const origin = req.get("Origin");
  next(origin && allowed.includes(origin) ? undefined : new HttpError(403, "Wrong origin"));
};

// Puts the admin into res.locals, if the cookie is good.
export const readSession: RequestHandler = async (req, res, next) => {
  const token = readCookie(req);
  const secrets = adminSecrets()!;
  const session = token ? await findSession(token, secrets.jwt) : null;
  if (session) {
    res.locals.admin = session.admin;
    // Hidden in every form of this login. Another site cannot read it, and it is useless for another login.
    res.locals.csrf = createHmac("sha256", secrets.csrf).update(session.id).digest("base64url");
  }
  next();
};

export const requireAdmin: RequestHandler = (req, res, next) => {
  if (res.locals.admin) return next();
  if (req.method === "GET" || req.method === "HEAD") return res.redirect(302, "/admin/login");
  next(new HttpError(401, "Not logged in"));
};

// After requireAdmin and after the form was read.
export const checkCsrf: RequestHandler = (req, res, next) => {
  if (req.method === "GET" || req.method === "HEAD") return next();
  const token: unknown = req.body?.csrf;
  next(typeof token === "string" && sameText(token, res.locals.csrf as string) ? undefined : new HttpError(403, "Wrong CSRF token"));
};

// Who is changing something. Only for routes after requireAdmin.
export const actor = (res: Response) => res.locals.admin as Actor;
