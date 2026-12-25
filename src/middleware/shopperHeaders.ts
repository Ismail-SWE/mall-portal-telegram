import helmet from "helmet";
import { inlineHashes } from "../lib/inlineScripts.js";

// Security headers of the shopper pages. The admin panel has its own, stricter ones (adminSession.ts).
export const shopperHeaders = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'none'"],
      // Our files, Telegram's script for the Mini App and the two short scripts inside the page.
      scriptSrc: ["'self'", "https://telegram.org", ...inlineHashes],
      // The styles stand inside the page, and the animations write style attributes.
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:"],
      mediaSrc: ["'self'"],
      fontSrc: ["'self'"],
      connectSrc: ["'self'"],
      formAction: ["'self'"],
      baseUri: ["'none'"],
      // Telegram in a browser shows a Mini App in a frame. No other site may.
      frameAncestors: ["'self'", "https://web.telegram.org"],
    },
  },
  // The old form of frameAncestors knows no exceptions and would close the site inside Telegram in a browser.
  frameguard: false,
  // Between our pages the address is sent, so telegram.js knows whether there is a page to go back to.
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
});
