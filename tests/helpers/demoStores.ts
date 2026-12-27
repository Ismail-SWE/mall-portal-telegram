import { categories, stores } from "../../scripts/seed-data.js";
import type { StoreRecord } from "../../src/services/searchService.js";
import { searchFields } from "../../src/services/searchFields.js";

// The 24 demo stores as the database gives them, without a database. Only the fields that the search reads.
export const demoStores = stores.map(([slug, brand, category, floor, , , , words]) => {
  const name = { uz: brand, ru: brand };
  const keywords = [...words];
  return {
    slug,
    name,
    keywords,
    categoryId: categories.find((item) => item.slug === category)!,
    floorId: { number: floor },
    ...searchFields({ name, keywords }),
  };
}) as unknown as StoreRecord[];
