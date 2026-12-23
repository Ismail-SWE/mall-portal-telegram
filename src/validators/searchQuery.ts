import { z } from "zod";

export const MAX_QUERY = 100;

// Anything invalid (a repeated parameter arrives as a list) counts as "not given", so a bad link still opens.
export const searchQuery = z.object({
  q: z.string().transform((text) => text.trim().slice(0, MAX_QUERY)).catch(""),
  category: z.string().regex(/^[a-z0-9-]{1,50}$/).optional().catch(undefined),
  lang: z.enum(["uz", "ru"]).catch("uz"),
  floor: z.string().regex(/^\d{1,2}$/).transform(Number).optional().catch(undefined),
});
