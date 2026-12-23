import { z } from "zod";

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
