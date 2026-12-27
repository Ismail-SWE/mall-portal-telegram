import path from "node:path";
import express, { type Router } from "express";
import { engine } from "express-handlebars";
import { adminRouter } from "./routes/admin.js";
import { apiRouter } from "./routes/api.js";
import { botRouter } from "./routes/bot.js";
import { cashierRouter } from "./routes/cashier.js";
import { couponsRouter } from "./routes/coupons.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { setLanguage } from "./middleware/language.js";
import { limitVisits } from "./middleware/rateLimit.js";
import { couponsMode, qrNavOn, statsOn } from "./config/env.js";
import { openPoint } from "./controllers/qrController.js";
import { FOR_YOU, JOURNEY } from "./lib/features.js";
import { inlineScripts } from "./lib/inlineScripts.js";
import { styles } from "./lib/styles.js";
import { assets } from "./lib/version.js";
import { shopperHeaders } from "./middleware/shopperHeaders.js";
import { statsRouter } from "./routes/stats.js";
import { healthRouter } from "./routes/health.js";
import { publicRouter } from "./routes/public.js";
import { seoRouter } from "./routes/seo.js";

// Falling snow on every page. After the winter: false.
const SNOW = true;

// Builds the application. It does not open a port: dev.ts does that locally, Vercel does it live.
export function createApp(extraRoutes?: Router) {
  const app = express();

  // Do not tell visitors which framework we use.
  app.disable("x-powered-by");

  // On Vercel one proxy stands in front of us and writes the visitor's address into X-Forwarded-For.
  // Anywhere else the header is whatever the client typed, so it is ignored.
  app.set("trust proxy", process.env.VERCEL ? 1 : false);

  app.engine("hbs", engine({ extname: ".hbs", defaultLayout: "main" }));
  app.set("view engine", "hbs");
  app.set("views", path.join(process.cwd(), "views"));
  app.locals.snow = SNOW;
  app.locals.journey = JOURNEY;
  app.locals.forYou = FOR_YOU;
  app.locals.stats = statsOn();
  app.locals.qrNav = qrNavOn();
  app.locals.coupons = couponsMode() !== "off";
  // Part of the address of the style file.
  app.locals.assets = assets;
  app.locals.styles = styles;
  app.locals.inlineScripts = inlineScripts;

  // Before the static files: their errors need a language for the error page too.
  app.use(setLanguage);
  app.use(express.static(path.join(process.cwd(), "public")));

  // Order matters (docs/ARCHITECTURE.md, section 4): special routes, languages, then errors.
  // The bot comes before the visitor limit: all Telegram messages arrive from a few shared addresses.
  app.use(botRouter());
  // Before the visitor limit too: it has its own (src/middleware/rateLimit.ts).
  if (statsOn()) app.use("/api/stats", statsRouter);
  // The tills and the coupons as well: the visitors on the same Wi-Fi must not use up their requests.
  if (couponsMode() !== "off") {
    app.use("/cashier", cashierRouter);
    app.use("/api/coupons", couponsRouter);
  }
  app.use(limitVisits);
  app.use(healthRouter);
  app.use("/api", apiRouter);
  app.use("/admin", adminRouter);
  app.use(seoRouter);
  // After the admin panel, which has its own headers.
  app.use(shopperHeaders);
  if (extraRoutes) app.use(extraRoutes);

  app.get("/", (req, res) => {
    const lang = req.acceptsLanguages("uz", "ru") || "uz";
    res.vary("Accept-Language").redirect(302, `/${lang}`);
  });
  app.get("/q/:id", openPoint);
  app.use("/uz", publicRouter);
  app.use("/ru", publicRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default createApp();
