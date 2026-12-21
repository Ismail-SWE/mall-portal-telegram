// The text a store can be found by, separated by "|".
// Stage 2 replaces the simple lower-casing with simplify() and normalize(), then re-indexes.
export function searchFields(store: { name: { uz: string; ru: string }; keywords: string[] }) {
  const text = [...new Set([store.name.uz, store.name.ru, ...store.keywords])].join("|").toLowerCase();
  return { searchText: text, searchKey: text };
}
