import mongoose from "mongoose";
import { databaseUri } from "./config/env.js";
import { HttpError } from "./lib/httpError.js";

// One connection attempt is shared by all requests.
let connection: Promise<typeof mongoose> | null = null;

export function connectDb(): Promise<typeof mongoose> {
  if (!connection) {
    const uri = databaseUri();
    if (!uri) return Promise.reject(new Error("Database is not configured"));
    connection = mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 }).catch((error: unknown) => {
      // Forget the failed attempt, so the next request tries again.
      connection = null;
      throw error;
    });
  }
  return connection;
}

// For pages: a database that is down must say "unavailable" (503), never "not found".
export async function requireDb(): Promise<void> {
  await connectDb().catch(() => {
    throw new HttpError(503, "Database is unavailable");
  });
}

// "Connected once" is not enough: ask the database whether it answers now.
export async function isDbUp(): Promise<boolean> {
  try {
    const { connection: current } = await connectDb();
    if (!current.db) return false;
    await current.db.admin().command({ ping: 1 }, { timeoutMS: 5000 });
    return true;
  } catch (error) {
    // Only the error type: the full message could contain connection details.
    console.error("Database check failed:", error instanceof Error ? error.name : "unknown error");
    return false;
  }
}

// The database was reachable before and is not now, for example the connection dropped in the middle of a query.
const OUTAGE_ERRORS = [
  "MongoNetworkError",
  "MongoNetworkTimeoutError",
  "MongoServerSelectionError",
  "MongooseServerSelectionError",
  // A transaction of the coupons that did not finish in its time.
  "MongoOperationTimeoutError",
];

export function isDbOutage(error: unknown): boolean {
  return error instanceof Error && OUTAGE_ERRORS.includes(error.name);
}
