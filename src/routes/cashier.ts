import express, { Router } from "express";
import * as cashier from "../controllers/cashierController.js";
import { checkCsrf, checkOrigin } from "../middleware/adminSession.js";
import { cashierArea, readCashier, requireCashier } from "../middleware/cashierSession.js";
import { notFound } from "../middleware/errors.js";
import { limitTills } from "../middleware/rateLimit.js";

// The panel of the tills. The order is the protection, as in the admin panel (src/routes/admin.ts).
export const cashierRouter = Router();

const readForm = express.urlencoded({ extended: false, limit: "5kb" });

cashierRouter.use(cashierArea, limitTills, checkOrigin, readCashier);
cashierRouter.get("/language/:lang", cashier.chooseLanguage);
cashierRouter.get("/login", cashier.showLogin);
cashierRouter.post("/login", readForm, cashier.sendLogin);

cashierRouter.use(requireCashier, readForm, checkCsrf);
cashierRouter.get("/", cashier.showScan);
cashierRouter.post("/check", cashier.sendCode);
cashierRouter.post("/redeem", cashier.sendRedeem);
cashierRouter.post("/undo", cashier.sendUndo);
cashierRouter.get("/history", cashier.showHistory);
cashierRouter.post("/logout", cashier.sendLogout);
cashierRouter.use(notFound);
