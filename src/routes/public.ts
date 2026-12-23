import { Router } from "express";
import { showStore, showStores } from "../controllers/storeController.js";

// Shopper pages. app.ts mounts this router twice: under /uz and under /ru.
export const publicRouter = Router();

publicRouter.get("/", (_req, res) => {
  res.render("home", { title: res.locals.t.home.title });
});
publicRouter.get("/stores", showStores);
publicRouter.get("/stores/:slug", showStore);
