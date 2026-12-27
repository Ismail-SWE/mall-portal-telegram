import { smartSearchOn } from "../config/env.js";
import type { Lang } from "../i18n/index.js";
import { nearest } from "../lib/fuzzy.js";
import { normalize } from "../lib/normalize.js";
import { SYNONYMS } from "../lib/synonyms.js";
import { loadStores, type Meaning, meaningOf, rankStores, type StoreRecord } from "./searchService.js";

type Search = { q: string; category?: string; floor?: number; lang: Lang };

// The word that was probably meant. It always comes from an open store or from synonyms.ts, never from the visitor's text.
// synonym: another word for the same thing, not a mistake.
export type Guess = { text: string; synonym: boolean };
// stores: the answer. maybe: when we are not sure enough to answer, the stores that the question "did you mean" is about.
export type Found = { stores: StoreRecord[]; guess?: Guess; maybe: StoreRecord[] };

// The same for the statistics: which store or category it was about, and whether we helped. Never the text itself.
export function meaningOfFound(q: string, { stores, guess }: Found): Meaning & { help?: "fixed" | "asked" } {
  if (!guess) return meaningOf(q, stores);
  return stores.length > 0 ? { ...meaningOf(guess.text, stores), help: "fixed" } : { found: false, help: "asked" };
}

// A longer text is a sentence, and each word costs a comparison with every word of the stores.
const MAX_WORDS = 6;
const MAX_MAYBE = 3;

// Words that say nothing about what is looked for.
const EMPTY_WORDS = new Set(
  ["va", "uchun", "bilan", "kerak", "bor", "bormi", "qayerda", "do'kon", "do'koni", "do'konlar", "do'konlari", "и", "для", "в", "на", "с", "где", "есть", "нужен", "нужна", "нужны", "купить", "магазин", "магазины"].map(normalize),
);
// sumkalar, sumkani, sumkalardan
const ENDINGS = /(?:lar)?(?:ning|ni|ga|dan|da|i|si)?$/;
const CYRILLIC = /\p{Script=Cyrillic}/u;
const LAST_VOWEL = /[aeiouy]+$/;

// The search of every page and of the bot. First the ordinary search, unchanged; only when it finds nothing: word by word, synonyms,
// spelling. All of it works on the stores that were just read, so it asks the database nothing more and never sees a hidden store.
export async function findStores({ q, lang, ...filters }: Search): Promise<Found> {
  const all = await loadStores(filters);
  return smartSearchOn() ? answer(all, q, lang) : { stores: rankStores(all, q, lang), maybe: [] };
}

export function answer(all: StoreRecord[], q: string, lang: Lang): Found {
  const search = (text: string) => rankStores(all, text, lang, true);
  const direct = search(q);
  const typed = normalize(q.trim().replace(/\s+/g, " "));
  if (direct.length > 0 || !typed || all.length === 0) return { stores: direct, maybe: [] };

  const words = readWords(all);
  const cyrillic = CYRILLIC.test(q);
  // The whole text first: "tom frod" is one name, not two words.
  const whole = readWord(typed, words, cyrillic, search);
  if (whole) return whole.sure ? { stores: whole.stores, guess: whole.guess, maybe: [] } : { stores: [], guess: whole.guess, maybe: whole.stores.slice(0, MAX_MAYBE) };

  const parts = typed.split(/[\s,.;:!?/+&-]+/).filter((part) => part && !EMPTY_WORDS.has(part));
  if (parts.length === 0 || parts.length > MAX_WORDS || parts[0] === typed) return { stores: [], maybe: [] };

  const read = parts.map((part) => {
    const stores = search(part);
    return { part, meant: stores.length > 0 ? { stores, sure: true, guess: undefined } : readWord(part, words, cyrillic, search) };
  });
  // A very short word may help to choose among stores, but alone it is no reason to suggest one.
  const known = read.flatMap(({ part, meant }) => (meant ? [{ ...meant, part }] : []));
  const [first] = known;
  if (!first || !known.some(({ part }) => part.length >= 4)) return { stores: [], maybe: [] };

  const text = (list: typeof known) => list.map(({ guess, part }) => guess?.text ?? words.get(part)?.show(cyrillic) ?? part).join(" ");
  const inAll = first.stores.filter((store) => known.every(({ stores }) => stores.includes(store)));
  if (inAll.length > 0 && known.length === parts.length) {
    const changed = known.filter(({ guess }) => guess);
    if (changed.length === 0) return { stores: inAll, maybe: [] };
    const guess = { text: text(known), synonym: changed.every((one) => one.guess!.synonym) };
    // A word that needed no guess and fits the same store confirms the other one: "guci sumka".
    return known.every(({ sure }) => sure) || changed.length < known.length ? { stores: inAll, guess, maybe: [] } : { stores: [], guess, maybe: inAll.slice(0, MAX_MAYBE) };
  }
  // "qizil krossovka", "dior krossovka": only a part fits. We ask about that part and do not pretend to have the rest.
  const useful = known.filter(({ part }) => part.length >= 4);
  const asked = inAll.length > 0 ? useful : [useful.reduce((a, b) => (b.stores.length < a.stores.length ? b : a))];
  const stores = asked[0]!.stores.filter((store) => asked.every((one) => one.stores.includes(store)));
  return { stores: [], guess: { text: text(asked), synonym: false }, maybe: stores.slice(0, MAX_MAYBE) };
}

// spelled: the word in the visitor's alphabet, if a store has it so.
type Word = { isName: boolean; show: (cyrillic: boolean) => string; spelled: (cyrillic: boolean) => string | undefined };
type Words = Map<string, Word>;

// Every word that an open store can be found by, in the form of normalize(), with a spelling to show.
function readWords(stores: StoreRecord[]): Words {
  const names = new Map<string, string[]>();
  const spellings = new Map<string, string[]>();
  const add = (text: string) => {
    const whole = normalize(text);
    // Pieces of 4 letters ("mara", "ford") fit too many other words.
    for (const [key, spelling] of [[whole, text], ...text.split(/\s+/).map((word) => [normalize(word), word])] as [string, string][]) {
      if (key.length < (key === whole ? 4 : 5)) continue;
      spellings.set(key, [...(spellings.get(key) ?? []), spelling]);
    }
  };
  for (const store of stores) {
    for (const name of [store.name.uz, store.name.ru]) {
      names.set(normalize(name), [...(names.get(normalize(name)) ?? []), name]);
      add(name);
    }
    for (const text of [...store.keywords, store.categoryId.name.uz, store.categoryId.name.ru]) add(text);
  }
  return new Map(
    [...spellings].map(([key, all]) => {
      // A brand is written as the store writes it, also when that is another alphabet.
      const own = names.get(key) ?? [];
      const spelled = (cyrillic: boolean) => {
        const fits = (text: string) => CYRILLIC.test(text) === cyrillic;
        return own.find(fits) ?? own[0] ?? all.find(fits) ?? (cyrillic ? sameInCyrillic(key, spellings) : key);
      };
      return [key, { isName: names.has(key), spelled, show: (cyrillic: boolean) => spelled(cyrillic) ?? all[0]! }];
    }),
  );
}

// "krossovka" → "кроссовки": the Russian word usually differs in its last vowel only.
function sameInCyrillic(key: string, spellings: Map<string, string[]>): string | undefined {
  const stem = key.replace(LAST_VOWEL, "");
  for (const [other, all] of spellings) {
    if (other.replace(LAST_VOWEL, "") !== stem) continue;
    const text = all.find((one) => CYRILLIC.test(one));
    if (text) return text;
  }
}

type Meant = { stores: StoreRecord[]; sure: boolean; guess?: Guess };

function readWord(typed: string, words: Words, cyrillic: boolean, search: (text: string) => StoreRecord[]): Meant | null {
  // The same word with an ending is no mistake, so nothing is asked.
  const stem = typed.replace(ENDINGS, "");
  if (stem.length >= 4 && stem !== typed && words.has(stem)) return { stores: search(stem), sure: true };
  // сумки, пальта. Not for names: Прадо is not Prada.
  if (cyrillic && typed.length >= 5) {
    const short = typed.replace(LAST_VOWEL, "");
    for (const [key, { isName }] of words) {
      if (!isName && short.length >= 4 && key.replace(LAST_VOWEL, "") === short) return { stores: search(key), sure: true };
    }
  }

  const synonym = SYNONYMS.get(typed) ?? SYNONYMS.get(stem);
  if (synonym) {
    const stores = search(synonym);
    const text = words.get(normalize(synonym))?.spelled(cyrillic);
    // Without the word in the visitor's alphabet the note would only confuse: "часы" is simply answered.
    if (stores.length > 0) return { stores, sure: true, guess: text ? { text, synonym: true } : undefined };
  }

  const near = nearest(typed, words.keys()) ?? (stem.length >= 4 && stem !== typed ? nearest(stem, words.keys()) : null);
  if (!near) return null;
  return { stores: search(near.word), sure: near.sure, guess: { text: words.get(near.word)!.show(cyrillic), synonym: false } };
}
