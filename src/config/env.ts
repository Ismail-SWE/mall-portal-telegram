import { z } from "zod";
import { JOURNEY } from "../lib/features.js";

// Each feature checks only its own variables, so a missing bot token never breaks the database.
const databaseSchema = z.object({
  MONGODB_URI: z
    .string()
    // Without a database name MongoDB would silently use one called "test".
    .regex(/^mongodb(\+srv)?:\/\/[^/]+\/[^/?]+/, "must look like mongodb+srv://.../database_name"),
});

// Returns null when the database is not configured. The value itself is never logged.
export function databaseUri(): string | null {
  const result = databaseSchema.safeParse(process.env);
  if (result.success) return result.data.MONGODB_URI;
  console.warn("MONGODB_URI is missing or has no database name (see .env.example)");
  return null;
}

// Must be the public HTTPS address: Telegram opens Mini Apps only over HTTPS.
const baseUrlSchema = z.url({ protocol: /^https$/ }).transform((url) => url.replace(/\/+$/, ""));

// Null when it is not configured.
export function publicBaseUrl(): string | null {
  return baseUrlSchema.safeParse(process.env.PUBLIC_BASE_URL).data ?? null;
}

// Counting of visits. Off unless STATS is "on", so a release never starts to count by itself, and it can be stopped
// without changing the code.
export const statsOn = () => process.env.STATS === "on";

// Smart Search: help when the ordinary search finds nothing (src/services/smartSearch.ts). Empty = only the ordinary search.
export const smartSearchOn = () => process.env.SMART_SEARCH === "on";

// The QR codes in the building. Off unless QR_NAV is "on": the buttons and the page of the admin are then not there, and a printed
// code opens the plain map.
export const qrNavOn = () => JOURNEY && process.env.QR_NAV === "on";

export type CouponsMode = "off" | "redeem" | "on";

// Digital coupons. "redeem" gives no new coupons, but the given ones still work at the tills: the first step when something is wrong.
// Without the secret the coupons stay off: the marks "one for each person" are made with it (src/services/couponService.ts).
export function couponsMode(): CouponsMode {
  const mode = process.env.COUPONS;
  if (mode !== "on" && mode !== "redeem") return "off";
  if (couponSecretSchema.safeParse(process.env.COUPON_SECRET).success) return mode;
  console.warn("COUPONS is set, but COUPON_SECRET is missing or shorter than 32 characters: coupons stay off");
  return "off";
}

const couponSecretSchema = z.string().min(32);
// Also true while coupons are switched off: /delete must still reach the ones given before.
export const hasCouponSecret = () => couponSecretSchema.safeParse(process.env.COUPON_SECRET).success;
export const couponSecret = () => couponSecretSchema.parse(process.env.COUPON_SECRET);

const botSchema = z.object({
  // Given by @BotFather.
  BOT_TOKEN: z.string().regex(/^\d+:[\w-]{30,}$/),
  PUBLIC_BASE_URL: baseUrlSchema,
});

// Telegram allows only these characters; at least 32 of them so it cannot be guessed.
const webhookSecretSchema = z.string().regex(/^[\w-]{32,256}$/);

export function botConfig(): { token: string; baseUrl: string } | null {
  const result = botSchema.safeParse(process.env);
  return result.success ? { token: result.data.BOT_TOKEN, baseUrl: result.data.PUBLIC_BASE_URL } : null;
}

export function webhookSecret(): string | null {
  const result = webhookSecretSchema.safeParse(process.env.BOT_WEBHOOK_SECRET);
  return result.success ? result.data : null;
}

// Two different random texts: one signs the login, the other makes the tokens of the forms.
const adminSchema = z
  .object({ JWT_SECRET: z.string().min(32), CSRF_SECRET: z.string().min(32) })
  .refine((secrets) => secrets.JWT_SECRET !== secrets.CSRF_SECRET);

// Null when they are missing or too short: the admin panel then stays closed, the shopper pages work.
export function adminSecrets(): { jwt: string; csrf: string } | null {
  const result = adminSchema.safeParse(process.env);
  return result.success ? { jwt: result.data.JWT_SECRET, csrf: result.data.CSRF_SECRET } : null;
}

export const MIN_PASSWORD = 12;
// Hashing a very long text would keep the server busy.
export const MAX_PASSWORD = 200;

const firstAdminSchema = z.object({
  ADMIN_SEED_EMAIL: z.string().trim().toLowerCase().pipe(z.email()),
  ADMIN_SEED_PASSWORD: z.string().min(MIN_PASSWORD).max(MAX_PASSWORD),
  ADMIN_SEED_NAME: z.string().trim().min(1).max(100).default("Admin"),
});

// Only for scripts/seed-admin.ts. The error names the variables, never their values.
export function firstAdmin(): { email: string; password: string; name: string } {
  const result = firstAdminSchema.safeParse(process.env);
  if (!result.success) {
    const names = [...new Set(result.error.issues.map((issue) => String(issue.path[0])))];
    throw new Error(`Check ${names.join(", ")} (a valid email; a password of ${MIN_PASSWORD} to ${MAX_PASSWORD} characters)`);
  }
  const { ADMIN_SEED_EMAIL: email, ADMIN_SEED_PASSWORD: password, ADMIN_SEED_NAME: name } = result.data;
  return { email, password, name };
}
