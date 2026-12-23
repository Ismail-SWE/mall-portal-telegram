import { Router } from "express";
import { showAbout, showHome, showPromotions } from "../controllers/pageController.js";
import { showStore, showStores } from "../controllers/storeController.js";
import { limitCatalogSearch } from "../middleware/rateLimit.js";

// Shopper pages. app.ts mounts this router twice: under /uz and under /ru.
export const publicRouter = Router();

publicRouter.get("/", showHome);
publicRouter.get("/stores", limitCatalogSearch, showStores);
publicRouter.get("/stores/:slug", showStore);
publicRouter.get("/promotions", showPromotions);
publicRouter.get("/about", showAbout);
