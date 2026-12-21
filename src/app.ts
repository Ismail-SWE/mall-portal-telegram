import path from "node:path";
import express, { type Router } from "express";
import { engine } from "express-handlebars";
import { botRouter } from "./routes/bot.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { setLanguage } from "./middleware/language.js";
import { healthRouter } from "./routes/health.js";
import { publicRouter } from "./routes/public.js";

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

  app.use(express.static(path.join(process.cwd(), "public")));
  app.use(setLanguage);

  // Order matters (docs/ARCHITECTURE.md, section 4): special routes, languages, then errors.
  app.use(healthRouter);
  // TEMPORARY: checks the trust proxy setting on Vercel. Returns only yes/no, no addresses.
  app.get("/debug/ip", (req, res) => {
    res.json({ matchesRealIp: !!req.ip && req.ip === req.get("x-real-ip"), forgedAccepted: req.ip === "203.0.113.9" });
  });
  app.use(botRouter());
  if (extraRoutes) app.use(extraRoutes);

  app.get("/", (req, res) => {
    const lang = req.acceptsLanguages("uz", "ru") || "uz";
    res.vary("Accept-Language").redirect(302, `/${lang}`);
  });
  app.use("/uz", publicRouter);
  app.use("/ru", publicRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default createApp();
