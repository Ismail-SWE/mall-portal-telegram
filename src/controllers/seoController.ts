import type { RequestHandler } from "express";
import { publicBaseUrl } from "../config/env.js";
import { FOR_YOU, JOURNEY } from "../lib/features.js";
import { HttpError } from "../lib/httpError.js";
import { listStoreSlugs } from "../services/storeService.js";

const PAGES = ["", "/stores", "/map", ...(JOURNEY ? ["/journey"] : []), "/promotions", "/about", "/help"];

// The admin panel is not named here: a search engine that may not open its pages would not see that they say "noindex".
export const showRobots: RequestHandler = (_req, res) => {
  const base = publicBaseUrl();
  // The page of Shopping Journey may be found, but every choice of stores has its own address: a search engine would never finish.
  const lines = ["User-agent: *", "Disallow: /api/", ...(JOURNEY ? ["Disallow: /*/journey?"] : []), "Disallow: /q/", ...(FOR_YOU ? ["Disallow: /*/for-you"] : []), ...(base ? [`Sitemap: ${base}/sitemap.xml`] : [])];
  res.type("text/plain").send(`${lines.join("\n")}\n`);
};

// Every shopper page in both languages, each with the address of the other one.
export const showSitemap: RequestHandler = async (_req, res) => {
  const base = publicBaseUrl();
  // A sitemap needs whole addresses, and the Host header must not be trusted for them.
  if (!base) throw new HttpError(404, "PUBLIC_BASE_URL is not configured");

  const slugs = await listStoreSlugs();
  // Slugs hold only a-z, 0-9 and "-", so nothing here has to be escaped for XML except the base, which can hold "&".
  const start = base.replaceAll("&", "&amp;");
  const urls = [...PAGES, ...slugs.map((slug) => `/stores/${encodeURIComponent(slug)}`)].flatMap((page) => {
    const both = (["uz", "ru"] as const).map((lang) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${start}/${lang}${page}"/>`).join("");
    return [`<url><loc>${start}/uz${page}</loc>${both}</url>`, `<url><loc>${start}/ru${page}</loc>${both}</url>`];
  });
  res
    .type("application/xml")
    .send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`,
    );
};
