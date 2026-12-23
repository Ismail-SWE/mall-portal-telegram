import { Router } from "express";
import { searchApi } from "../controllers/storeController.js";
import { limitSearch } from "../middleware/rateLimit.js";

export const apiRouter = Router();

apiRouter.get("/search", limitSearch, searchApi);
