import { describe, expect, it } from "vitest";
import { stores as seed } from "../../scripts/seed-data.js";
import { normalize } from "../../src/lib/normalize.js";
import { SYNONYMS } from "../../src/lib/synonyms.js";
import { rankStores } from "../../src/services/searchService.js";
import { answer } from "../../src/services/smartSearch.js";
import { demoStores } from "../helpers/demoStores.js";

const slugs = (list: { slug: string }[]) => list.map(({ slug }) => slug);
const find = (q: string) => {
  const { stores, guess, maybe } = answer(demoStores, q, "uz");
  return { stores: slugs(stores), text: guess?.text, maybe: slugs(maybe) };
};
const SHOES = ["adidas", "nike"];

describe("answer: what the ordinary search finds stays as it is", () => {
  const words = [...new Set(seed.flatMap(([, name, , , , , , keywords]) => [name, ...keywords]))].filter((word) => word.length > 3);
  it("every name and keyword gives the same stores in the same order, without a question", () => {
    for (const q of [...words, "", "kiyim", "обувь", "oyoq kiyim", "do'kon"]) {
      const { stores, guess } = answer(demoStores, q, "uz");
      expect(slugs(stores), q).toEqual(slugs(rankStores(demoStores, q, "uz")));
      expect(guess, q).toBeUndefined();
    }
  });
});

describe("answer: spelling", () => {
  it.each([
    ["krasovka", SHOES, "krossovka"],
    ["krosovka", SHOES, "krossovka"],
    ["красовка", SHOES, "кроссовки"],
    ["krossvoka", SHOES, "krossovka"],
    ["adiddas", ["adidas"], "Adidas"],
    ["адидаз", ["adidas"], "Adidas"],
    ["pradaa", ["prada"], "Prada"],
    ["pnadora", ["pandora"], "Pandora"],
    ["shakalad", ["blackberry", "godiva"], "shokolad"],
    ["шакалад", ["blackberry", "godiva"], "шоколад"],
    ["timberlnad", ["timberland"], "Timberland"],
    ["tom frod", ["tom-ford"], "Tom Ford"],
  ])("%s is corrected", (q, stores, text) => {
    expect(find(q)).toEqual({ stores, text, maybe: [] });
  });

  it.each([
    ["nkie", ["nike"], "Nike"],
    ["guci", ["gucci"], "Gucci"],
    ["гучи", ["gucci"], "Gucci"],
    ["нйак", ["nike"], "Nike"],
    // A curtain. The visitor may mean it, so we ask.
    ["parda", ["prada"], "Prada"],
    ["прадо", ["prada"], "Prada"],
  ])("%s is only asked about", (q, maybe, text) => {
    expect(find(q)).toEqual({ stores: [], text, maybe });
  });
});

describe("answer: endings, synonyms, several words", () => {
  it.each([
    ["krossovkalar", SHOES],
    ["sumkalarni", ["gucci", "prada"]],
    ["сумки", ["gucci", "prada"]],
    ["adidas krossovka", ["adidas"]],
    ["nike кроссовки", ["nike"]],
    ["ayollar sumkasi", ["gucci", "prada"]],
    ["krossovka kerak", SHOES],
    ["nike do'koni", ["nike"]],
  ])("%s is answered without a question", (q, stores) => {
    expect(find(q)).toEqual({ stores, text: undefined, maybe: [] });
  });

  it.each([
    ["sneakers", SHOES, "krossovka"],
    ["кеды", SHOES, "кроссовки"],
    // No store writes this word in Cyrillic, so there is nothing to name.
    ["парфюм", ["dior"], undefined],
    ["guci sumka", ["gucci"], "Gucci sumka"],
  ])("%s", (q, stores, text) => {
    expect(find(q)).toEqual({ stores, text, maybe: [] });
  });

  it("every synonym leads to a store: a line in synonyms.ts that finds nothing is a mistake", () => {
    for (const [typed, word] of SYNONYMS) expect(find(typed).stores.length, `${typed} → ${word}`).toBeGreaterThan(0);
  });

  it.each([
    ["gucchi", "Gucci"],
    ["blekberi", "BlackBerry"],
    ["naik", "Nike"],
    ["chiko", "Chicco"],
    ["есть ли у вас макс мара", "Max Mara"],
    ["adidasda chegirma", "Adidas"],
  ])("%s: a brand is shown as the store writes it", (q, text) => {
    expect(find(q).text).toBe(text);
  });

  it("two wishes that we have both of are both answered", () => {
    expect(find("nike adidas")).toEqual({ stores: ["nike", "adidas"], text: undefined, maybe: [] });
    expect(find("sumka va tufli").stores).toEqual(["gucci", "prada", "ecco"]);
    expect(find("nkie adidas")).toEqual({ stores: [], text: "Nike Adidas", maybe: ["nike", "adidas"] });
    // The brand is the wish, the thing only describes it.
    expect(find("parfum chanel")).toEqual({ stores: [], text: "Chanel", maybe: ["chanel"] });
  });

  it.each(["to'y", "той", "плата", "плату", "часы работы", "soat nechada ochiladi", "ayollar hojatxonasi", "детская площадка", "мужская куртка"])("%s is about something else", (q) => {
    expect(find(q)).toEqual({ stores: [], text: undefined, maybe: [] });
  });

  it("платья finds платье", () => {
    expect(find("платья").stores).toEqual(slugs(rankStores(demoStores, "платье", "uz")));
  });

  it("a store without keywords does not break the search", () => {
    const { keywords: _none, ...bare } = demoStores[0]!;
    expect(slugs(answer([bare as (typeof demoStores)[0], ...demoStores.slice(1)], "adiddas", "uz").stores)).toEqual(["adidas"]);
  });

  it("asks only about the part that is known and does not promise the rest", () => {
    expect(find("qizil krossovka")).toEqual({ stores: [], text: "krossovka", maybe: SHOES });
    expect(find("dior krossovka")).toEqual({ stores: [], text: "Dior", maybe: ["dior"] });
  });
});

describe("answer: short, foreign and hostile texts", () => {
  const foreign =
    "dori dorixona аптека telefon телефон noutbuk kitob книга bank банк kino кино mashina машина televizor mebel мебель gul цветы pitsa пицца burger osh plov baliq рыба sut молоко olma go'sht мясо qalam ruchka gilam ковер eshik oyna okno stol stul samsung apple xiaomi zara puma lacoste levis barber salon sartarosh basseyn bilet xarita karta valyuta ish vakansiya salom привет rahmat quyosh abcde qwerty asdfgh zzzz 12345 hello money paper water green qizil красный yashil wifi parkovka парковка hojatxona туалет lift namoz kurtka куртка ko'zoynak очки zontik зонт stakan lampa kreslo dars maktab школа mike ii ab".split(
      " ",
    );
  it.each(foreign)("%s gives no store and no question", (q) => {
    expect(find(q)).toEqual({ stores: [], text: undefined, maybe: [] });
  });

  it("three letters never lead to a guess", () => {
    for (const q of ["nke", "leg", "doi", "xyz"]) expect(find(q).text, q).toBeUndefined();
  });

  it.each(["'", ".*", "$ne", "|", "\\", "<script>alert(1)</script>", "\u0000", "👟"])("%s is plain text", (q) => {
    expect(find(q)).toEqual({ stores: [], text: undefined, maybe: [] });
  });

  it("the text of the visitor never comes back in the question", () => {
    expect(find("<b>krasovka</b> krossovka").text ?? "").not.toContain("<");
  });

  it("the longest text is answered quickly", () => {
    const texts = ["щ".repeat(100), Array(50).fill("a").join(" "), "krasovka ".repeat(11), "krasovka sumkka shakalad kostum botinki pandara"];
    for (const q of texts) answer(demoStores, q, "uz");
    const start = performance.now();
    for (let i = 0; i < 10; i++) for (const q of texts) answer(demoStores, q, "uz");
    // About 2 ms each; the limit is wide because a busy computer must not fail the test.
    expect((performance.now() - start) / 40).toBeLessThan(50);
  });
});

// Not chosen by hand: one random mistake in every name and long keyword. The generator always gives the same row.
describe("answer: random mistakes", () => {
  let seedNumber = 20261227;
  const random = (below: number) => {
    seedNumber = (seedNumber * 1103515245 + 12345) % 2147483648;
    return Math.floor((seedNumber / 2147483648) * below);
  };
  const LETTERS = "abdefgiklmnoprstuvxyz";
  const spoil = (word: string) => {
    const at = 1 + random(word.length - 1);
    const letter = LETTERS[random(LETTERS.length)]!;
    const kinds = [word.slice(0, at) + word.slice(at + 1), word.slice(0, at) + letter + word.slice(at), word.slice(0, at) + letter + word.slice(at + 1)];
    const pair = Math.min(at, word.length - 2);
    return [...kinds, word.slice(0, pair) + word[pair + 1] + word[pair] + word.slice(pair + 2)][random(4)]!;
  };

  it("finds or suggests the store for at least 95 of 100", () => {
    const words = seed.flatMap(([slug, name, , , , , , keywords]) => [
      [slug, normalize(name)] as const,
      ...keywords.map((word) => [slug, normalize(word)] as const).filter(([, word]) => word.length >= 5),
    ]);
    let [right, all] = [0, 0];
    for (const [slug, word] of words) {
      if (word.length < 4) continue;
      for (let i = 0; i < 10; i++) {
        const { stores, guess, maybe } = answer(demoStores, spoil(word), "uz");
        all++;
        // "maybe" shows three stores at most, so for a product any of its stores will do.
        const shown = slugs([...stores, ...maybe]);
        const meant = slugs(rankStores(demoStores, word, "uz"));
        if (shown.includes(slug) || (guess && meant.includes(shown[0]!))) right++;
      }
    }
    expect(all).toBeGreaterThan(900);
    expect(right / all).toBeGreaterThan(0.95);
  });
});
