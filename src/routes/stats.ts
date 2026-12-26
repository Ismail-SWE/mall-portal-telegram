import express, { Router } from "express";
import { chooseStats, takeParcel } from "../controllers/statsController.js";
import { limitChoices, limitParcels } from "../middleware/rateLimit.js";
import { ownPageOnly, wantsToCount } from "../middleware/stats.js";

// Takes events and answers with nothing: the numbers are shown only inside the admin panel.
export const statsRouter = Router();

// The order is the protection: the body is read only from our own pages, within the limit, from visitors who take part.
statsRouter.use(ownPageOnly);
statsRouter.post("/", limitParcels, wantsToCount, express.json({ limit: "16kb" }), takeParcel);
statsRouter.post("/choice", limitChoices, express.json({ limit: "1kb" }), chooseStats);
