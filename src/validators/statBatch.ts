import { z } from "zod";
import { AIMS } from "../lib/forYou.js";
import { MAX_STOPS } from "../lib/journeyPlan.js";

export const MAX_EVENTS = 60;

const slug = z.string().regex(/^[a-z0-9-]{1,50}$/);
const PAGES = ["home", "stores", "map", "journey", "promotions", "about", "help"] as const;

// Everything that may be counted. There is no field for a text, so a search text or a name cannot arrive here even by mistake.
const event = z.union([
  z.strictObject({ type: z.literal("visit"), again: z.boolean() }),
  z.strictObject({ type: z.literal("view"), page: z.enum(PAGES) }),
  z.strictObject({ type: z.literal("view"), page: z.literal("store"), store: slug }),
  z.strictObject({ type: z.literal("category"), category: slug }),
  z.strictObject({ type: z.literal("search"), found: z.boolean(), help: z.enum(["fixed", "asked"]).optional(), store: slug.optional(), category: slug.optional() }),
  // The visitor used what Smart Search had offered. Not a new search.
  z.strictObject({ type: z.literal("hint") }),
  z.strictObject({ type: z.literal("contact"), by: z.enum(["phone", "telegram"]), store: slug.optional() }),
  // The visitor used the map; the map page or the one on the home page.
  z.strictObject({ type: z.literal("map") }),
  z.strictObject({ type: z.literal("route"), store: slug }),
  z.strictObject({ type: z.literal("journeyStart"), stores: z.array(slug).min(1).max(MAX_STOPS), suggested: z.literal(true).optional() }),
  z.strictObject({ type: z.literal("journeyEnd"), all: z.boolean() }),
  // The two questions on the home page: shown, passed over or answered. Only the first answer is sent, not each change of it.
  z.strictObject({ type: z.literal("questions"), act: z.enum(["shown", "skipped"]) }),
  z.strictObject({ type: z.literal("questions"), act: z.literal("answered"), aim: z.enum(AIMS), categories: z.array(slug).max(20) }),
  z.strictObject({ type: z.literal("promotion"), act: z.enum(["seen", "opened"]), id: z.string().regex(/^[0-9a-f]{24}$/) }),
]);

// What public/js/stats.js sends. strictObject: an unknown field refuses the whole parcel.
export const statBatch = z.strictObject({
  // Random and new for each parcel, so it does not lead back to the visitor.
  id: z.uuid(),
  channel: z.enum(["site", "miniapp"]),
  lang: z.enum(["uz", "ru"]),
  device: z.enum(["phone", "tablet", "desktop"]),
  events: z.array(event).min(1).max(MAX_EVENTS),
});

export type StatEvent = z.infer<typeof event>;
