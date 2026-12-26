import { expect, it } from "vitest";
import { recommend } from "../../src/lib/forYou.js";

const categories = ["men", "women", "kids", "shoes", "cosmetics", "sweets"];
// men-1 ... sweets-4, as on the live site: four stores in each category.
const stores = categories.flatMap((category) => [1, 2, 3, 4].map((n) => ({ slug: `${category}-${n}`, categoryId: { slug: category } })));
const ask = (wish: Partial<Parameters<typeof recommend>[0]>) => {
  const found = recommend({ aim: "shopping", chosen: [], categories, stores, onOffer: new Set(), day: 0, ...wish });
  return found.stores.map(({ slug }) => slug);
};
const kinds = (slugs: string[]) => slugs.map((slug) => slug.split("-")[0]);

it("takes the chosen categories in turn, four stores in all", () => {
  expect(ask({ chosen: ["sweets", "kids"] })).toEqual(["kids-1", "sweets-1", "kids-2", "sweets-2"]);
  expect(ask({ chosen: ["men"] })).toEqual(["men-1", "men-2", "men-3", "men-4"]);
});

it("shows every store of a category first on one of four days", () => {
  expect(new Set([0, 1, 2, 3].map((day) => ask({ chosen: ["men", "kids", "shoes", "women"], day })[0]))).toEqual(new Set(["men-1", "men-2", "men-3", "men-4"]));
  // More categories than places: the days change the categories too.
  expect(new Set([0, 1, 2, 3, 4, 5].flatMap((day) => kinds(ask({ chosen: categories, day }))))).toEqual(new Set(categories));
});

it("in time shows every store of every category that belongs to the answers", () => {
  const days = Array.from({ length: 60 }, (_, day) => day);
  const seen = (wish: Parameters<typeof ask>[0]) => new Set(days.flatMap((day) => ask({ ...wish, day })));
  const of = (...names: string[]) => names.flatMap((name) => [1, 2, 3, 4].map((n) => `${name}-${n}`)).sort();
  expect([...seen({ aim: "gifts", chosen: ["men", "women", "kids"] })].sort()).toEqual(of("cosmetics", "kids", "men", "sweets", "women"));
  for (const chosen of [["men"], ["men", "women"], ["men", "women", "kids", "shoes"], categories]) expect([...seen({ aim: "explore", chosen })].sort()).toEqual(of(...categories));
});

it("discounts: stores with a promotion come first, on any day", () => {
  for (const day of [0, 1, 2, 3]) expect(ask({ aim: "discounts", chosen: ["men", "kids"], onOffer: new Set(["kids-3", "shoes-1"]), day })[0]).toBe("kids-3");
});

it("gifts: two places are for cosmetics and sweets, also when nothing was chosen", () => {
  expect(ask({ aim: "gifts", chosen: ["men", "women", "kids"] })).toEqual(["men-1", "women-1", "cosmetics-1", "sweets-1"]);
  expect(ask({ aim: "gifts", chosen: ["cosmetics"] })).toEqual(["cosmetics-1", "cosmetics-2", "sweets-1", "sweets-2"]);
  expect(kinds(ask({ aim: "gifts" }))).toEqual(["cosmetics", "sweets", "cosmetics", "sweets"]);
});

it("explore: two places are for categories that were not chosen", () => {
  for (const day of [0, 1, 7]) {
    const found = kinds(ask({ aim: "explore", chosen: ["men"], day }));
    expect(found.slice(0, 2)).toEqual(["men", "men"]);
    expect(found.slice(2)).not.toContain("men");
    expect(new Set(found.slice(2)).size).toBe(2);
  }
  expect(ask({ aim: "explore", chosen: categories })).toHaveLength(4);
});

it("leaves out a category that was hidden later or has no stores", () => {
  expect(ask({ chosen: ["men", "kids"], categories: ["men", "women"] })).toEqual(["men-1", "men-2", "men-3", "men-4"]);
  // Nothing left of the choice: as if nothing was chosen.
  expect(kinds(ask({ chosen: ["kids"], categories: ["men", "women"] }))).toEqual(["men", "women", "men", "women"]);
  expect(ask({ stores: [] })).toEqual([]);
});
