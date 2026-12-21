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
