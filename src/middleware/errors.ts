import type { ErrorRequestHandler, RequestHandler } from "express";
import type { messages } from "../i18n/index.js";
import { isDbOutage } from "../db.js";
import { HttpError } from "../lib/httpError.js";
import { doNotKeep } from "./pageCache.js";

// Reached only when no route answered the request.
export const notFound: RequestHandler = (_req, _res, next) => {
  next(new HttpError(404, "Page not found"));
};

// Express recognises an error handler by its four parameters.
export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  doNotKeep(res);
  const status = statusOf(error);
  // Details go to our log only; the visitor sees a general text.
  // A database error can contain the server address, so only its type is logged.
  if (status === 503) console.error("Unavailable:", error instanceof Error ? error.name : "unknown error");
  else if (status >= 500) console.error(error);

  // Scripts call /api and need a short code, not a page.
  if (/^\/api(\/|$)/i.test(req.path)) {
    res.status(status).json({ error: status });
    return;
  }

  // The admin panel has its own look and texts (src/routes/admin.ts).
  if (res.locals.adminArea) {
    res.status(status).render("admin/error", { layout: "admin", title: "Xato", text: adminText(status) });
    return;
  }

  // So has the cashier panel (src/routes/cashier.ts).
  if (res.locals.cashierArea) {
    const { errors: texts } = (res.locals.t as (typeof messages)["uz"]).cashier;
    res.status(status).render("cashier/error", { layout: "cashier", text: texts[String(status) as "404"] ?? texts.other });
    return;
  }

  const errors = (res.locals.t as (typeof messages)["uz"]).errors;
  let page = errors.server;
  if (status === 404) page = errors.notFound;
  else if (status === 503) page = errors.unavailable;
  else if (status === 429) page = errors.tooMany;
  else if (status < 500) page = errors.badRequest;

  res.status(status).render("error", {
    status,
    title: `${page.title} | Mohir Mall`,
    heading: page.title,
    text: page.text,
    // An error page has no address worth showing in search results.
    links: null,
    // Not a page that somebody wanted to open.
    stats: false,
  });
};

function adminText(status: number): string {
  if (status === 401) return "Kirish muddati tugagan. Qaytadan kiring. O'zgarish saqlanmadi.";
  if (status === 403) return "So'rov rad etildi: sahifa eskirgan yoki so'rov boshqa saytdan kelgan. Hech narsa o'zgarmadi. Sahifani yangilab, qayta urinib ko'ring.";
  if (status === 404) return "Bunday sahifa yoki yozuv yo'q.";
  if (status === 429) return "Urinishlar juda ko'p. 15 daqiqadan keyin qayta urinib ko'ring.";
  if (status === 503) return "Xizmat vaqtincha ishlamayapti. Birozdan keyin qayta urinib ko'ring.";
  return status < 500 ? "So'rov noto'g'ri. Hech narsa o'zgarmadi." : "Kutilmagan xato. Hech narsa o'zgarmadi.";
}

function statusOf(error: unknown): number {
  if (isDbOutage(error)) return 503;

  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === "number" && status >= 400 && status < 600 ? status : 500;
}
