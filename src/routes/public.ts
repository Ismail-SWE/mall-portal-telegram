import { Router } from "express";

// Shopper pages. app.ts mounts this router twice: under /uz and under /ru.
export const publicRouter = Router();

publicRouter.get("/", (_req, res) => {
  res.render("home", { title: res.locals.t.home.title });
});
