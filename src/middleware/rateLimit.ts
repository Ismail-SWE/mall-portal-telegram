import type { RequestHandler, Response } from "express";
import mongoose from "mongoose";
import { RateLimiterMemory, RateLimiterMongo, RateLimiterRes } from "rate-limiter-flexible";
import { isDbOutage, requireDb } from "../db.js";
import { addressKey } from "../lib/addressKey.js";
import { HttpError } from "../lib/httpError.js";
import { searchQuery } from "../validators/searchQuery.js";

const LIMIT = { points: 60, duration: 60, keyPrefix: "search" };

let shared: Promise<RateLimiterMongo> | null = null;

// Counts in MongoDB, because Vercel can run several copies of the server.
// MongoDB deletes a counter by itself soon after its minute is over.
function sharedLimiter(): Promise<RateLimiterMongo> {
  shared ??= (async () => {
    const limiter = new RateLimiterMongo({
      ...LIMIT,
      storeClient: mongoose.connection,
      tableName: "rateLimits",
      disableIndexesCreation: true,
      // A visitor over the limit is refused from memory, without asking the database again.
      inMemoryBlockOnConsumed: LIMIT.points,
    });
    await limiter.createIndexes();
    return limiter;
  })().catch((error: unknown) => {
    // Forget the failed attempt, so the next request tries again.
    shared = null;
    throw error;
  });
  return shared;
}

// Used only while the shared counter fails: weaker (each server copy counts alone), but search keeps working.
const backup = new RateLimiterMemory(LIMIT);

async function count(key: string): Promise<void> {
  try {
    await (await sharedLimiter()).consume(key);
  } catch (error) {
    // Without a database the search cannot work either, so do not wait for it a second time.
    if (error instanceof RateLimiterRes || isDbOutage(error)) throw error;
    console.error("Rate limit store failed, counting in memory:", error instanceof Error ? error.name : "unknown error");
    await backup.consume(key);
  }
}

// 60 searches a minute for one address, the API and the catalogue together.
export const limitSearch: RequestHandler = async (req, res, next) => {
  await requireDb();
  await count(addressKey(req.ip ?? "unknown")).catch((error: unknown) => refuse(res, error));
  next();
};

// Every page reads the database, so one address cannot open them without end. Counted in memory:
// a shared counter would add a database write to each page view.
const visits = new RateLimiterMemory({ points: 300, duration: 60, keyPrefix: "visit" });

export const limitVisits: RequestHandler = async (req, res, next) => {
  await visits.consume(addressKey(req.ip ?? "unknown")).catch((error: unknown) => refuse(res, error));
  next();
};

function refuse(res: Response, error: unknown): never {
  if (!(error instanceof RateLimiterRes)) throw error;
  res.set("Retry-After", String(Math.max(1, Math.ceil(error.msBeforeNext / 1000))));
  throw new HttpError(429, "Too many requests");
}

// Opening the catalogue without a search text is ordinary browsing and is not counted.
export const limitCatalogSearch: RequestHandler = (req, res, next) =>
  searchQuery.parse(req.query).q ? limitSearch(req, res, next) : next();
