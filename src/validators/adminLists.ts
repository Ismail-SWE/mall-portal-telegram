import { z } from "zod";
import { startOfDay } from "../lib/tashkentTime.js";

// The search, filters and order of the lists, from the address. As on the site, anything invalid counts as "not given".
const words = z.string().transform((text) => text.trim().slice(0, 100)).catch("");
const oneOf = <const T extends string[]>(values: T) => z.enum(values).optional().catch(undefined);
const id = z.string().regex(/^[0-9a-f]{24}$/).optional().catch(undefined);

export const storeList = z.object({
  q: words,
  category: id,
  floor: id,
  status: oneOf(["shown", "hidden"]),
  sort: z.enum(["place", "-place", "name", "-name", "category", "-category", "-changed"]).catch("place"),
});

export const promotionList = z.object({
  q: words,
  owner: oneOf(["mall", "store"]),
  status: oneOf(["now", "soon", "over", "hidden"]),
  sort: z.enum(["-end", "end", "name", "-name"]).catch("-end"),
});

export const auditList = z.object({
  page: z.string().regex(/^[1-9]\d{0,4}$/).transform(Number).catch(1),
  entity: oneOf(["store", "category", "promotion", "floor", "settings", "admin", "coupons", "cashier"]),
  action: oneOf(["create", "update", "activate", "deactivate", "delete", "login", "logout"]),
});

const isDay = (text: string) => {
  try {
    return /^\d{4}-\d{2}-\d{2}$/.test(text) && Boolean(startOfDay(text));
  } catch {
    return false;
  }
};
const day = z.string().refine(isDay).optional().catch(undefined);

export const statsView = z.object({
  period: z.enum(["today", "7", "30", "dates"]).catch("7"),
  channel: oneOf(["site", "miniapp", "bot"]),
  from: day,
  to: day,
});

// The heat map: which floor, and which store has its numbers beside the plan.
export const statMap = z.object({ floor: z.string().regex(/^[1-9]$/).catch(""), store: z.string().regex(/^[a-z0-9-]{1,50}$/).catch("") });

// The chart of the page views: by the hour, day, week or month.
export const statStep = z.object({ by: z.enum(["hour", "day", "week", "month"]).catch("hour") });

const COUNTED = ["name", "opens", "searches", "routes", "contacts", "journeys"] as const;
export const statStores = z.object({ q: words, sort: z.enum([...COUNTED, ...COUNTED.map((name) => `-${name}` as const)]).catch("-opens") });

// The promotions and their coupons. store "mall": the promotions of the whole mall.
const PROMOTION_NUMBERS = ["seen", "opened", "issued", "used", "rate"] as const;
export const statPromotions = z.object({
  store: z.string().regex(/^[a-z0-9-]{1,50}$/).optional().catch(undefined),
  category: z.string().regex(/^[a-z0-9-]{1,50}$/).optional().catch(undefined),
  promotion: id,
  by: z.enum(["day", "week", "month"]).catch("day"),
  sort: z.enum(["name", "-name", ...PROMOTION_NUMBERS, ...PROMOTION_NUMBERS.map((name) => `-${name}` as const)]).catch("-used"),
});
