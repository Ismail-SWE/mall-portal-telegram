import { existsSync } from "node:fs";
import { Router } from "express";
import { createApp } from "./app.js";
import { HttpError } from "./lib/httpError.js";

// Local start only. Vercel never runs this file, so the test routes below cannot go live.
// Read local secrets from .env. On Vercel they come from the project settings instead.
if (existsSync(".env")) process.loadEnvFile(".env");

const errorPreview = Router();

errorPreview.get("/dev/error/500", () => {
  throw new Error("Test error: this text must not reach the browser");
});
errorPreview.get("/dev/error/503", () => {
  throw new HttpError(503, "Test error: service unavailable");
});

const port = Number(process.env.PORT ?? 3000);

createApp(errorPreview).listen(port, (error) => {
  if (error) throw error;
  console.log(`Mohir Mall: http://localhost:${port}`);
});
