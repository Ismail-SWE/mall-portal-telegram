import { Router } from "express";
import { smartSearchOn } from "../config/env.js";
import { searchApi, suggestApi } from "../controllers/storeController.js";
import { limitSearch, limitSuggestions } from "../middleware/rateLimit.js";

export const apiRouter = Router();

apiRouter.get("/search", limitSearch, searchApi);
apiRouter.get("/suggest", (_req, _res, next) => next(smartSearchOn() ? undefined : "router"), limitSuggestions, suggestApi);
