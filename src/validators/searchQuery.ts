import { z } from "zod";

export const MAX_QUERY = 100;

const floor = z.string().regex(/^\d{1,2}$/).transform(Number).optional().catch(undefined);

// Anything invalid (a repeated parameter arrives as a list) counts as "not given", so a bad link still opens.
export const searchQuery = z.object({
  q: z.string().transform((text) => text.trim().slice(0, MAX_QUERY)).catch(""),
  category: z.string().regex(/^[a-z0-9-]{1,50}$/).optional().catch(undefined),
  lang: z.enum(["uz", "ru"]).catch("uz"),
  floor,
});

// "" = no store asked for. An impossible name becomes null: the map then says that there is no such store.
export const mapQuery = z.object({
  floor,
  store: z.string().regex(/^[a-z0-9-]{0,50}$/).nullable().default("").catch(null),
  // Which of the two entrances (upstairs: escalators) the way begins at. Not given = the nearer one.
  from: z.enum(["1", "2"]).optional().catch(undefined),
  // A service room of that floor. Unknown or impossible ("") = none is chosen: rooms belong to the drawing, nobody has an old link to them.
  room: z.string().regex(/^[a-z0-9-]{1,50}$/).optional().catch(""),
});
