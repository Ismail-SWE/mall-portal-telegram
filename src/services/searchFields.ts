import { normalize, simplify } from "../lib/normalize.js";

type Searchable = { name: { uz: string; ru: string }; keywords: string[] };

// The text a store can be found by, separated by "|": as written, and in one common Latin form.
export function searchFields(store: Searchable) {
  const parts = [store.name.uz, store.name.ru, ...store.keywords];
  const join = (change: (text: string) => string) => [...new Set(parts.map(change))].join("|");
  return { searchText: join(simplify), searchKey: join(normalize) };
}
