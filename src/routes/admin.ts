import express, { Router } from "express";
import { sendBrowser, showAnalytics } from "../controllers/admin/analyticsController.js";
import { showHeatMap } from "../controllers/admin/analyticsMap.js";
import { showPromotionStats } from "../controllers/admin/analyticsPromotions.js";
import { showAudience, showJourneyStats, showOneStore, showStoreStats } from "../controllers/admin/analyticsTabs.js";
import { cashiersAdmin } from "../controllers/admin/cashierController.js";
import { couponsAdmin } from "../controllers/admin/couponController.js";
import { categoriesAdmin, promotionsAdmin, sendFloor, sendSettings, showFloors, showSettings, storesAdmin } from "../controllers/admin/contentController.js";
import { showAudit, showDashboard } from "../controllers/admin/dashboardController.js";
import { printPoints, showPoints } from "../controllers/admin/qrController.js";
import { sendLogin, sendLogout, showLogin } from "../controllers/admin/sessionController.js";
import { couponsMode } from "../config/env.js";
import { HttpError } from "../lib/httpError.js";
import { adminArea, checkCsrf, checkOrigin, readSession, requireAdmin } from "../middleware/adminSession.js";
import { notFound } from "../middleware/errors.js";

// The admin panel. The order is the protection (docs/ARCHITECTURE.md, 5.2): nothing is read from the form before the
// Origin check, and no route below "requireAdmin" can be reached without a login and, for a change, the form's token.
export const adminRouter = Router();

const readForm = express.urlencoded({ extended: false, limit: "50kb" });

adminRouter.use(adminArea, checkOrigin, readSession);
adminRouter.get("/login", showLogin);
// No token here: before the login there is no session to make it from. The Origin check protects this form.
adminRouter.post("/login", readForm, sendLogin);

adminRouter.use(requireAdmin, readForm, checkCsrf);
adminRouter.post("/logout", sendLogout);
adminRouter.get("/", showDashboard);
adminRouter.get("/analytics", showAnalytics);
adminRouter.get("/analytics/audience", showAudience);
adminRouter.get("/analytics/stores", showStoreStats);
adminRouter.get("/analytics/stores/:slug", showOneStore);
adminRouter.get("/analytics/map", showHeatMap);
adminRouter.get("/analytics/journeys", showJourneyStats);
adminRouter.get("/analytics/promotions", showPromotionStats);
adminRouter.post("/analytics/browser", sendBrowser);
adminRouter.use("/stores", storesAdmin);
adminRouter.use("/categories", categoriesAdmin);
adminRouter.use(["/promotions/:id/coupons", "/cashiers"], (_req, _res, next) => next(couponsMode() === "off" ? new HttpError(404, "Coupons are off") : undefined));
adminRouter.use("/promotions/:id/coupons", couponsAdmin);
adminRouter.use("/promotions", promotionsAdmin);
adminRouter.use("/cashiers", cashiersAdmin);
adminRouter.get("/floors", showFloors);
adminRouter.post("/floors/:id", sendFloor);
adminRouter.get("/qr", showPoints);
adminRouter.get("/qr/print", printPoints);
adminRouter.get("/settings", showSettings);
adminRouter.post("/settings", sendSettings);
adminRouter.get("/audit", showAudit);
// An unknown address ends here, so that no page with the token of the admin gets the rules of the shopper pages.
adminRouter.use(notFound);
