import { z } from "zod";
import { AIMS } from "../lib/forYou.js";

export const MAX_QUERY = 100;

const floor = z.string().regex(/^\d{1,2}$/).transform(Number).optional().catch(undefined);

// Anything invalid (a repeated parameter arrives as a list) counts as "not given", so a bad link still opens.
export const searchQuery = z.object({
  q: z.string().transform((text) => text.trim().slice(0, MAX_QUERY)).catch(""),
  category: z.string().regex(/^[a-z0-9-]{1,50}$/).optional().catch(undefined),
  lang: z.enum(["uz", "ru"]).catch("uz"),
  floor,
});

// The place that the visitor has marked: a QR code ("1-03"), a store beside them ("z-1-02") or a service room ("r-1-bank").
const place = z.string().regex(/^(\d-\d{2}|z-\d-\d{2}|r-\d-[a-z0-9-]{1,50})$/).optional();

// "" = no store asked for. An impossible name becomes null: the map then says that there is no such store.
export const mapQuery = z.object({
  floor,
  store: z.string().regex(/^[a-z0-9-]{0,50}$/).nullable().default("").catch(null),
  // Which of the two entrances (upstairs: escalators) the way begins at. Not given = the nearer one.
  from: z.enum(["1", "2"]).optional().catch(undefined),
  // It wins over "from".
  at: place.catch(undefined),
  // The visitor is showing where they stand, on this floor. "store", or "floor" and "room", stay the place they want to go to.
  pick: floor,
  // They stand on another floor than that place: 1 = show the way to the escalators first.
  first: z.literal("1").optional().catch(undefined),
  // A service room of that floor. Unknown or impossible ("") = none is chosen: rooms belong to the drawing, nobody has an old link to them.
  room: z.string().regex(/^[a-z0-9-]{1,50}$/).optional().catch(""),
});

// A list of names: "gucci,prada", or the ticked boxes of the form, which arrive as a list. Impossible names are left out.
const slugs = z
  .union([z.string(), z.array(z.string())])
  .transform((value) => [...new Set([value].flat().join(",").split(",").filter((slug) => /^[a-z0-9-]{1,50}$/.test(slug)))])
  .catch([]);

// The answers of the two questions on the home page.
export const forYouQuery = z.object({ aim: z.enum(AIMS).catch("shopping"), categories: slugs });

export const journeyQuery = z.object({
  stores: slugs,
  // The visited ones, in the order of the visits.
  done: slugs,
  from: z.enum(["1", "2"]).optional().catch(undefined),
  floor,
  // An impossible one becomes "": the page then says that there is no such place.
  at: place.catch(""),
  // Asking for that place: "1" the list of the codes, "map" a store in the drawing.
  where: z.enum(["1", "map"]).optional().catch(undefined),
  // edit: choose the stores again; end: the visitor finished the journey.
  edit: z.literal("1").optional().catch(undefined),
  end: z.literal("1").optional().catch(undefined),
});
