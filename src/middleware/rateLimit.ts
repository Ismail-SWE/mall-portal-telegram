import { createHash } from "node:crypto";
import type { Request, RequestHandler, Response } from "express";
import mongoose from "mongoose";
import { RateLimiterMemory, RateLimiterMongo, RateLimiterRes } from "rate-limiter-flexible";
import { isDbOutage, requireDb } from "../db.js";
import { addressKey } from "../lib/addressKey.js";
import { HttpError } from "../lib/httpError.js";
import { searchQuery } from "../validators/searchQuery.js";

// inMemoryBlockOnConsumed: a visitor over the limit is refused from memory, without asking the database again.
const LIMIT = { points: 60, duration: 60, keyPrefix: "search", inMemoryBlockOnConsumed: 60 };

type Limit = { points: number; duration: number; keyPrefix: string; inMemoryBlockOnConsumed?: number };
const shared = new Map<Limit, Promise<RateLimiterMongo>>();

// Counts in MongoDB, because Vercel can run several copies of the server.
// MongoDB deletes a counter by itself soon after its time is over.
function sharedLimiter(limit: Limit): Promise<RateLimiterMongo> {
  let limiter = shared.get(limit);
  if (!limiter) {
    limiter = (async () => {
      const made = new RateLimiterMongo({
        ...limit,
        storeClient: mongoose.connection,
        tableName: "rateLimits",
        disableIndexesCreation: true,
      });
      await made.createIndexes();
      return made;
    })().catch((error: unknown) => {
      // Forget the failed attempt, so the next request tries again.
      shared.delete(limit);
      throw error;
    });
    shared.set(limit, limiter);
  }
  return limiter;
}

// Used only while the shared counter fails: weaker (each server copy counts alone), but search keeps working.
const backup = new RateLimiterMemory(LIMIT);

async function count(key: string): Promise<void> {
  try {
    await (await sharedLimiter(LIMIT)).consume(key);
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

// The list under the search field of the home page asks after every pause in the typing, and the visitors of the mall may share one
// Wi-Fi address. With its own counter it cannot use up the searches of the catalogue. In memory, like the pages.
const suggestions = new RateLimiterMemory({ points: 300, duration: 60, keyPrefix: "suggest" });

export const limitSuggestions: RequestHandler = async (req, res, next) => {
  await suggestions.consume(addressKey(req.ip ?? "unknown")).catch((error: unknown) => refuse(res, error));
  next();
};

// Parcels of events have their own counters. The visitors of the mall may share one Wi-Fi address: their statistics must not use up
// the pages of the limit above. The second counter is for all addresses together, so that a flood cannot keep the database busy.
const parcels = new RateLimiterMemory({ points: 240, duration: 60, keyPrefix: "parcel" });
const allParcels = new RateLimiterMemory({ points: 1200, duration: 60, keyPrefix: "parcels" });

export const limitParcels: RequestHandler = async (req, res, next) => {
  await parcels.consume(addressKey(req.ip ?? "unknown")).catch((error: unknown) => refuse(res, error));
  await allParcels.consume("all").catch((error: unknown) => refuse(res, error));
  next();
};

// "Do not count me" must work also while the counters above are used up. It does not touch the database.
const choices = new RateLimiterMemory({ points: 60, duration: 60, keyPrefix: "choice" });

export const limitChoices: RequestHandler = async (req, res, next) => {
  await choices.consume(addressKey(req.ip ?? "unknown")).catch((error: unknown) => refuse(res, error));
  next();
};

// The coupons. An address may be the Wi-Fi of the whole mall, so the narrow limit is for the person whom Telegram has named.
// In memory: the numbers of the people are written nowhere. A person can have only one coupon of a campaign anyway.
const couponAddresses = new RateLimiterMemory({ points: 900, duration: 60, keyPrefix: "coupon-ip" });
const couponPeople = new RateLimiterMemory({ points: 40, duration: 60, keyPrefix: "coupon" });

export const limitCoupons: RequestHandler = async (req, res, next) => {
  await couponAddresses.consume(addressKey(req.ip ?? "unknown")).catch((error: unknown) => refuse(res, error));
  next();
};
export const limitPerson = async (res: Response, telegramId: number) => void (await couponPeople.consume(telegramId).catch((error: unknown) => refuse(res, error)));

// Guessing the password: 20 tries in 15 minutes from one address, 5 for one email. Always counted in the database:
// a refusal kept in memory would not know that the right password on another copy of the server cleared the counter.
const LOGIN_ADDRESS = { points: 20, duration: 15 * 60, keyPrefix: "login-ip" };
const LOGIN_EMAIL = { points: 5, duration: 15 * 60, keyPrefix: "login-email" };
const emailKey = (email: string) => createHash("sha256").update(email).digest("base64url");

// Counted before the password is checked, so many tries at the same moment are counted too.
// There is no backup counter here: when the store fails, nobody can log in.
export async function countLogin(req: Request, res: Response, email: string): Promise<void> {
  // The login may be the first thing this copy of the server is asked for.
  await requireDb();
  try {
    // The address first: a refused address must not use up the tries of somebody's email.
    await (await sharedLimiter(LOGIN_ADDRESS)).consume(addressKey(req.ip ?? "unknown"));
    await (await sharedLimiter(LOGIN_EMAIL)).consume(emailKey(email));
  } catch (error) {
    refuse(res, error);
  }
}

// The right password: the failed tries of this email are forgotten.
export async function forgetFailedLogins(email: string): Promise<void> {
  await (await sharedLimiter(LOGIN_EMAIL)).delete(emailKey(email));
}

// The tills. They stand on the Wi-Fi of the mall, one address together with the visitors, so a cashier who has logged in is counted by
// the own number: neither a crowd on the site nor somebody who opens the login page without end can close the tills.
const tills = new RateLimiterMemory({ points: 300, duration: 60, keyPrefix: "till" });

export const limitTills: RequestHandler = async (req, res, next) => {
  const cashier = res.locals.cashier as { _id: unknown } | undefined;
  await tills.consume(cashier ? String(cashier._id) : addressKey(req.ip ?? "unknown")).catch((error: unknown) => refuse(res, error));
  next();
};

// Only wrong logins are counted, and only for the address. No limit for one login: the passwords are 12 random characters made by us and
// cannot be guessed, but anybody could lock a cashier out by typing wrong ones. This limit keeps the server from checking them without end.
const TILL_ADDRESS = { points: 300, duration: 15 * 60, keyPrefix: "till-ip" };

export async function countTillLogin(req: Request, res: Response): Promise<void> {
  await requireDb();
  await (await sharedLimiter(TILL_ADDRESS)).consume(addressKey(req.ip ?? "unknown")).catch((error: unknown) => refuse(res, error));
}
export const giveBackTillLogin = async (req: Request) => void (await (await sharedLimiter(TILL_ADDRESS)).reward(addressKey(req.ip ?? "unknown")));

// Codes that do not exist or are too old: 30 in 15 minutes for one cashier, so nobody can try them out. Counted before the check and
// given back after a right one. Returns false when there were too many.
const WRONG_CODES = { points: 30, duration: 15 * 60, keyPrefix: "till-code" };

export async function mayTryCode(cashierId: string): Promise<boolean> {
  try {
    await (await sharedLimiter(WRONG_CODES)).consume(cashierId);
    return true;
  } catch (error) {
    if (error instanceof RateLimiterRes) return false;
    throw error;
  }
}

export const giveBackTry = async (cashierId: string) => void (await (await sharedLimiter(WRONG_CODES)).reward(cashierId));

function refuse(res: Response, error: unknown): never {
  if (!(error instanceof RateLimiterRes)) throw error;
  res.set("Retry-After", String(Math.max(1, Math.ceil(error.msBeforeNext / 1000))));
  throw new HttpError(429, "Too many requests");
}

// Opening the catalogue without a search text is ordinary browsing and is not counted.
export const limitCatalogSearch: RequestHandler = (req, res, next) =>
  searchQuery.parse(req.query).q ? limitSearch(req, res, next) : next();
