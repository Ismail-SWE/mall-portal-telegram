import { Router } from "express";
import { couponsMode } from "../config/env.js";
import { showCoupons } from "../controllers/couponsController.js";
import { showForYou } from "../controllers/forYouController.js";
import { showJourney } from "../controllers/journeyController.js";
import { showMap } from "../controllers/mapController.js";
import { showAbout, showHelp, showHome, showPromotions } from "../controllers/pageController.js";
import { showStore, showStores } from "../controllers/storeController.js";
import { FOR_YOU, JOURNEY } from "../lib/features.js";
import { mallTelegram } from "../middleware/mallTelegram.js";
import { keepMinute, keepPage } from "../middleware/pageCache.js";
import { limitCatalogSearch } from "../middleware/rateLimit.js";

// Shopper pages. app.ts mounts this router twice: under /uz and under /ru.
export const publicRouter = Router();

publicRouter.use(keepPage);
// Only for pages that exist: a wrong address must not cost a question to the database.
publicRouter.get(["/", "/stores/:slug", "/map", "/promotions", "/about", "/help"], mallTelegram);
publicRouter.get("/", showHome);
// The limit first: a refused search must not cost a question either.
publicRouter.get("/stores", limitCatalogSearch, mallTelegram, showStores);
publicRouter.get("/stores/:slug", showStore);
publicRouter.get("/map", keepMinute, showMap);
if (JOURNEY) publicRouter.get("/journey", mallTelegram, keepMinute, showJourney);
if (FOR_YOU) publicRouter.get("/for-you", keepMinute, showForYou);
publicRouter.get("/promotions", showPromotions);
// Asked each time and not once at the start: the tests switch it.
publicRouter.get("/coupons", (_req, _res, next) => next(couponsMode() === "off" ? "route" : undefined), mallTelegram, showCoupons);
publicRouter.get("/about", showAbout);
publicRouter.get("/help", showHelp);
