import express, { Router } from "express";
import { claimOne, listMine } from "../controllers/couponsController.js";
import { limitCoupons } from "../middleware/rateLimit.js";
import { ownPageOnly } from "../middleware/stats.js";
import { telegramPerson } from "../middleware/telegramPerson.js";

// The coupons of the person who has opened the Mini App. The page itself is the same for everybody (public.ts), so it can be kept.
export const couponsRouter = Router();

couponsRouter.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
}, limitCoupons);
couponsRouter.get("/", telegramPerson, listMine);
couponsRouter.post("/", ownPageOnly, telegramPerson, express.json({ limit: "1kb" }), claimOne);
