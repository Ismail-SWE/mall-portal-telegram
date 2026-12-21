import { Router } from "express";
import { version } from "../lib/version.js";

export const healthRouter = Router();

// Monitoring asks this address whether the service works.
// There is no database yet, so the honest answer is 503 "degraded"; step 2 adds the real check.
healthRouter.get("/health", (_req, res) => {
  res.status(503).json({
    status: "degraded",
    version,
    commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
    db: "down",
  });
});
