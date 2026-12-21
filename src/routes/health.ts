import { Router } from "express";
import { isDbUp } from "../db.js";
import { version } from "../lib/version.js";

export const healthRouter = Router();

// Monitoring asks this address whether the service works: 200 only when the database answers.
healthRouter.get("/health", async (_req, res) => {
  const up = await isDbUp();
  res.status(up ? 200 : 503).json({
    status: up ? "ok" : "degraded",
    version,
    commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
    db: up ? "ok" : "down",
  });
});
