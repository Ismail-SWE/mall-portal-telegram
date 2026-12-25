import { Router } from "express";
import { showRobots, showSitemap } from "../controllers/seoController.js";
import { keepPage } from "../middleware/pageCache.js";

// Files for search engines. They have no language in their address.
export const seoRouter = Router();

seoRouter.get("/robots.txt", showRobots);
seoRouter.get("/sitemap.xml", keepPage, showSitemap);
