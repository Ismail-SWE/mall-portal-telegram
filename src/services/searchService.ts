import type { Types } from "mongoose";
import { requireDb } from "../db.js";
import type { Lang } from "../i18n/index.js";
import { normalize, simplify } from "../lib/normalize.js";
import { Category, Floor, Store } from "../models/index.js";

type Text = { uz: string; ru: string };
type Search = { q: string; category?: string; floor?: number; lang: Lang };

// Is there a word in the text that begins with the query?
function startsWord(text: string, query: string): boolean {
  for (let at = text.indexOf(query); at !== -1; at = text.indexOf(query, at + 1)) {
    if (at === 0 || !/[\p{L}\p{N}']/u.test(text[at - 1]!)) return true;
  }
  return false;
}

// 1 = full name, 2 = start of the name or of a word in it, 3 = inside the name, 4 = keyword, 5 = category, null = no match.
// careful: a very short text counts only at the start of a word, so that "ish" does not find "qish".
function tier(names: string[], indexed: string, categories: string[], query: string, careful: boolean): number | null {
  if (names.includes(query)) return 1;
  if (names.some((name) => startsWord(name, query))) return 2;
  const inside = (parts: string[], shortest: number) =>
    parts.some((part) => (careful && query.length < shortest ? startsWord(part, query) : part.includes(query)));
  if (inside(names, 3)) return 3;
  if (inside(indexed.split("|"), 4)) return 4;
  return inside(categories, 4) ? 5 : null;
}

// What a search was about, for the statistics: the text itself is never passed on. The store or the category is named only when the
// text is its name or, from 3 letters, the beginning of it, and only one fits. "found" are the stores that this search showed.
export type Meaning = { found: boolean; store?: string; category?: string };

export function meaningOf(q: string, found: Awaited<ReturnType<typeof searchStores>>): Meaning {
  const key = normalize(q.trim().replace(/\s+/g, " "));
  if (!key || found.length === 0) return { found: found.length > 0 };
  const only = (fits: (name: string) => boolean): Omit<Meaning, "found"> | null => {
    const named = (name: Text) => fits(normalize(name.uz)) || fits(normalize(name.ru));
    const stores = found.filter((store) => named(store.name));
    if (stores.length === 1) return { store: stores[0]!.slug };
    const categories = new Set(found.filter((store) => named(store.categoryId.name)).map((store) => store.categoryId.slug));
    return stores.length === 0 && categories.size === 1 ? { category: [...categories][0]! } : null;
  };
  return { found: true, ...(only((name) => name === key) ?? (key.length >= 3 ? only((name) => name.startsWith(key)) : null)) };
}

// The word "store" itself, as normalize() writes it: do'kon, do'konlar, магазин, магазины.
const ANY_STORE = new Set(["dokon", "dokonlar", "magazin", "magaziny", "magazini"]);

// Active stores that pass the filters, in no order.
export async function loadStores({ category, floor }: Pick<Search, "category" | "floor">) {
  await requireDb();

  // $eq accepts only a plain value, so an operator object can never act as a filter.
  const [categoryDoc, floorDoc] = await Promise.all([
    category === undefined ? undefined : Category.findOne({ slug: { $eq: category } }).select("_id").lean(),
    floor === undefined ? undefined : Floor.findOne({ number: { $eq: floor } }).select("_id").lean(),
  ]);
  if (categoryDoc === null || floorDoc === null) return [];

  return Store.find({
    isActive: true,
    ...(categoryDoc && { categoryId: categoryDoc._id }),
    ...(floorDoc && { floorId: floorDoc._id }),
  })
    .populate<{ categoryId: { _id: Types.ObjectId; slug: string; name: Text; isActive?: boolean } }>({
      path: "categoryId",
      model: Category,
      select: "slug name isActive",
    })
    .populate<{ floorId: { _id: Types.ObjectId; number: number; name: Text } }>({
      path: "floorId",
      model: Floor,
      select: "number name",
    })
    .lean();
}

export type StoreRecord = Awaited<ReturnType<typeof loadStores>>[number];

// Active stores, best match first. An empty query lists all stores that pass the filters.
export async function searchStores({ q, lang, ...filters }: Search) {
  return rankStores(await loadStores(filters), q, lang);
}

export function rankStores(stores: StoreRecord[], q: string, lang: Lang, careful = false): StoreRecord[] {
  const byName = new Intl.Collator(lang);
  const text = q.trim().replace(/\s+/g, " ");
  if (!text) return stores.sort((a, b) => byName.compare(a.name[lang], b.name[lang]));

  // The text is compared here, in memory: it never becomes part of a database query.
  const exact = simplify(text);
  const key = normalize(text);
  // Only apostrophes: nothing to search for.
  if (!key) return [];

  const found = stores
    .flatMap((store) => {
      const names = [store.name.uz, store.name.ru];
      // Read from the category itself, not from a copy in the store, so a renamed category is never outdated.
      const categories = [store.categoryId.name.uz, store.categoryId.name.ru];
      const exactTier = tier(names.map(simplify), store.searchText, categories.map(simplify), exact, careful);
      const keyTier = tier(names.map(normalize), store.searchKey, categories.map(normalize), key, careful);
      if (exactTier === null && keyTier === null) return [];
      const best = Math.min(exactTier ?? 9, keyTier ?? 9);
      // Inside one tier the spelling the shopper typed comes first.
      return [{ store, rank: best * 2 + (exactTier === best ? 0 : 1) }];
    })
    .sort((a, b) => a.rank - b.rank || byName.compare(a.store.name[lang], b.store.name[lang]))
    .map(({ store }) => store);
  // Nobody is called "store": the shopper wants to see the stores, not an empty page.
  return found.length === 0 && ANY_STORE.has(key) ? stores.sort((a, b) => byName.compare(a.name[lang], b.name[lang])) : found;
}
