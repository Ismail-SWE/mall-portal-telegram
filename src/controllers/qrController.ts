import type { RequestHandler } from "express";
import { findPoint } from "../lib/navPoints.js";

// The address inside the printed QR codes: /q/1-03. It has no language, because a phone's camera does not say one: the browser does.
// The codes stay on the walls whatever happens to this feature, so while it is off they still open the map.
export const openPoint: RequestHandler<{ id: string }> = (req, res) => {
  const lang = req.acceptsLanguages("uz", "ru") || "uz";
  res.vary("Accept-Language").set("Cache-Control", "no-store");
  if (!req.app.locals.qrNav) return res.redirect(302, `/${lang}/map`);
  // Only our own ids go on, never the text of the address. "0" is no place: the page then says so and asks where the visitor is.
  res.redirect(302, `/${lang}/journey?at=${findPoint(req.params.id)?.id ?? "0"}`);
};
