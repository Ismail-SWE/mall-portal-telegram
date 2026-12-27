import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { reindexStores } from "../../scripts/reindex-lib.js";
import { connectDb } from "../../src/db.js";
import { Category, Floor, Store } from "../../src/models/index.js";
import { searchFields } from "../../src/services/searchFields.js";
import { searchStores } from "../../src/services/searchService.js";
import { findStores } from "../../src/services/smartSearch.js";
import { startTestDb } from "../helpers/db.js";

let stop: () => Promise<void>;

// [slug, name uz, name ru, category, floor, keywords, active]
const fixtures: [string, string, string, string, number, string[], boolean][] = [
  ["dokon-apostrophe", "Do'kon Markazi", "Центр", "men", 1, ["kostyum"], true],
  ["dokon-plain", "Dokon Plus", "Плюс", "men", 2, [], true],
  ["nuron", "Nuron", "Нурон", "men", 1, [], true],
  ["yangi-nur", "Yangi Nur", "Янги Нур", "women", 1, [], true],
  ["zinur", "Zinur", "Зинур", "women", 2, [], true],
  ["nur", "Nur", "Нур", "women", 2, ["nur"], true],
  ["nur-old", "Nur Eski", "Нур Эски", "women", 2, [], false],
  ["sharf-uyi", "Şarf uyi", "Дом шарфов", "women", 2, [], true],
  ["nafis", "Nafis", "Нафис", "women", 1, ["sharf"], true],
  ["kids-world", "Bolalar olami", "Детский мир", "men", 2, [], true],
  ["shoe-shop", "Qadam", "Кадам", "shoes", 3, [], true],
  // Alphabetical order is the opposite of the expected order.
  ["kiyim-uyi", "Yangi Kiyim", "Янги", "women", 3, [], true],
  ["kiyim-keyword", "Oydin", "Ойдин", "women", 3, ["kiyim"], true],
  ["kiyim-category", "Aziza", "Азиза", "clothes", 3, [], true],
  ["tog", "Tog' Çevar", "Гора", "men", 1, [], true],
];

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
  const categories = await Category.create(
    [
      ["men", "men", "men"],
      ["women", "women", "women"],
      ["shoes", "Poyabzal", "Обувь"],
      ["clothes", "Bolalar kiyimi", "Детская одежда"],
    ].map(([slug, uz, ru], order) => ({ slug, order, name: { uz, ru } })),
  );
  const floors = await Floor.create(
    ([1, 2, 3] as const).map((number) => ({
      number,
      name: { uz: `${number}`, ru: `${number}` },
      svgKey: "floor-1" as const,
      zones: [{ zoneId: "z", label: "z" }],
    })),
  );
  await Store.create(
    fixtures.map(([slug, uz, ru, category, floor, keywords, isActive]) => ({
      slug,
      name: { uz, ru },
      description: { uz: "-", ru: "-" },
      categoryId: categories.find((item) => item.slug === category)!._id,
      floorId: floors.find((item) => item.number === floor)!._id,
      zoneId: `z-${slug}`,
      keywords,
      isActive,
      ...searchFields({ name: { uz, ru }, keywords }),
    })),
  );
});
afterAll(async () => stop());

async function slugs(q: string, filters: { category?: string; floor?: number } = {}) {
  return (await searchStores({ q, lang: "uz", ...filters })).map((store) => store.slug);
}

describe("searchStores: spelling", () => {
  it.each(["do'kon", "doʻkon", "do‘kon", "dokon", "дўкон", "dökon", "dõkon", "DO'KON", "do\u0308kon", "ДУ\u0306КОН"])(
    "%s finds both spellings",
    async (q) => {
      expect((await slugs(q)).sort()).toEqual(["dokon-apostrophe", "dokon-plain"]);
    },
  );

  it.each(["sharf", "şarf", "шарф", "s\u0327arf", "ŞARF"])("%s finds the scarf stores, name before keyword", async (q) => {
    expect(await slugs(q)).toEqual(["sharf-uyi", "nafis"]);
  });

  it.each(["tog'", "toğ", "тоғ", "çevar", "chevar", "чевар"])("%s finds the store", async (q) => {
    expect(await slugs(q)).toEqual(["tog"]);
  });

  it.each(["Детский мир", "детский", "Детский мир".normalize("NFD"), "  МИР  "])("Russian name: %s", async (q) => {
    expect(await slugs(q)).toEqual(["kids-world"]);
  });
});

describe("searchStores: order", () => {
  it("full name, then name or word start, then inside the name", async () => {
    expect(await slugs("Nur")).toEqual(["nur", "nuron", "yangi-nur", "zinur"]);
  });

  it("puts the exact spelling first inside one tier", async () => {
    expect(await slugs("dokon")).toEqual(["dokon-plain", "dokon-apostrophe"]);
    expect(await slugs("do'kon")).toEqual(["dokon-apostrophe", "dokon-plain"]);
  });
});

describe("searchStores: category name", () => {
  it.each(["poyabzal", "обувь", "ОБУВ", "поябзал"])("%s finds the stores of the category", async (q) => {
    expect(await slugs(q)).toEqual(["shoe-shop"]);
  });

  it("comes after a name match and a keyword match", async () => {
    expect(await slugs("kiyim")).toEqual(["kiyim-uyi", "kiyim-keyword", "kiyim-category"]);
  });

  it("follows a renamed category without a reindex", async () => {
    await Category.updateOne({ slug: "shoes" }, { name: { uz: "Tufli", ru: "Туфли" } });
    expect(await slugs("poyabzal")).toEqual([]);
    expect(await slugs("tufli")).toEqual(["shoe-shop"]);
  });
});

describe("searchStores: the word \"store\" itself", () => {
  it.each(["do'kon", "дўкон", "dökon", "do'konlar", "magazin", "магазин", "Магазины"])("%s lists all stores when none is called so", async (q) => {
    const filters = { category: "women", floor: 2 };
    expect(await slugs(q, filters)).toEqual(await slugs("", filters));
    expect(await slugs(q, filters)).toHaveLength(3);
  });

  it("a store that has the word in its name still wins", async () => {
    expect((await slugs("do'kon")).sort()).toEqual(["dokon-apostrophe", "dokon-plain"]);
  });
});

describe("searchStores: filters", () => {
  it("combines the text with category and floor", async () => {
    expect(await slugs("sharf", { floor: 2 })).toEqual(["sharf-uyi"]);
    expect(await slugs("nur", { category: "women", floor: 2 })).toEqual(["nur", "zinur"]);
    expect(await slugs("nur", { category: "men" })).toEqual(["nuron"]);
  });

  it("finds nothing for an unknown category or floor", async () => {
    expect(await slugs("nur", { category: "unknown" })).toEqual([]);
    expect(await slugs("nur", { floor: 9 })).toEqual([]);
  });

  it("never shows an inactive store", async () => {
    expect(await slugs("Nur Eski")).toEqual([]);
  });
});

describe("searchStores: unusual input", () => {
  it.each([".*", "$", "$ne", "^nur", "nur|", "nur|нур", "[", "(", "\\", "'"])("%s is plain text", async (q) => {
    expect(await slugs(q)).toEqual([]);
  });

  it("does not accept an operator object as a category", async () => {
    await expect(slugs("nur", { category: { $ne: "men" } as unknown as string })).rejects.toThrow();
  });

  it.each(["", "   "])("an empty query lists all active stores by name", async (q) => {
    expect(await slugs(q, { floor: 1 })).toEqual(["dokon-apostrophe", "nafis", "nuron", "tog", "yangi-nur"]);
  });
});

describe("findStores", () => {
  const find = async (q: string, filters: { category?: string; floor?: number } = {}) => {
    const { stores, guess, maybe } = await findStores({ q, lang: "uz", ...filters });
    return { stores: stores.map(({ slug }) => slug), text: guess?.text, maybe: maybe.map(({ slug }) => slug) };
  };
  beforeEach(() => {
    process.env.SMART_SEARCH = "on";
  });
  afterEach(() => {
    delete process.env.SMART_SEARCH;
  });

  it("is the ordinary search when it is switched off", async () => {
    delete process.env.SMART_SEARCH;
    expect(await find("Naffis")).toEqual({ stores: [], text: undefined, maybe: [] });
    expect((await find("sharf")).stores).toEqual(await slugs("sharf"));
  });

  it("corrects a mistake inside the chosen floor and category only", async () => {
    expect(await find("Naffis")).toEqual({ stores: ["nafis"], text: "Nafis", maybe: [] });
    expect(await find("Naffis", { floor: 2 })).toEqual({ stores: [], text: undefined, maybe: [] });
  });

  it("never names a hidden store, not even in a question", async () => {
    await Store.updateOne({ slug: "nafis" }, { isActive: false });
    expect(await find("Naffis")).toEqual({ stores: [], text: undefined, maybe: [] });
    await Store.updateOne({ slug: "nafis" }, { isActive: true });
  });
});

describe("reindexStores", () => {
  it("rebuilds outdated search fields and changes nothing the second time", async () => {
    await Store.updateOne({ slug: "nafis" }, { searchText: "old", searchKey: "old" });
    expect(await slugs("sharf")).toEqual(["sharf-uyi"]);
    const before = (await Store.findOne({ slug: "nafis" }).orFail()).updatedAt;

    expect(await reindexStores()).toBe(1);
    expect(await slugs("sharf")).toEqual(["sharf-uyi", "nafis"]);
    expect((await Store.findOne({ slug: "nafis" }).orFail()).updatedAt).toEqual(before);
    expect(await reindexStores()).toBe(0);
  });
});
