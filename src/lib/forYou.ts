// "For you": which stores fit the answers of the visitor. A plain rule by category, so everybody can be told why a store is there.

export const AIMS = ["shopping", "discounts", "gifts", "explore"] as const;
export type Aim = (typeof AIMS)[number];

const MOST_STORES = 4;
// Of the 4 places, so many are for categories that the visitor did not choose (aims "gifts" and "explore").
const EXTRA = 2;
const GIFTS = ["cosmetics", "sweets"];

type Item = { slug: string; categoryId: { slug: string } };
type Wish<S> = {
  aim: Aim;
  chosen: string[];
  // The categories that exist now, in the order of the catalogue. A chosen one that was hidden later is left out.
  categories: string[];
  stores: S[];
  // Stores with a promotion now.
  onOffer: Set<string>;
  // The number of the day. Every day another store of a category comes first; otherwise some stores would never be shown.
  day: number;
};

const turn = <T>(list: T[], by: number) => list.map((_, index) => list[(index + by) % list.length]!);

export function recommend<S extends Item>({ aim, chosen, categories, stores: all, onOffer, day }: Wish<S>): { stores: S[]; categories: string[] } {
  // They arrive in the alphabet of a language; both languages must show the same stores.
  const stores = [...all].sort((a, b) => (a.slug < b.slug ? -1 : 1));
  const filled = categories.filter((category) => stores.some((store) => store.categoryId.slug === category));
  const wished = filled.filter((category) => chosen.includes(category));
  // Nothing chosen: gifts are found among the gift categories, everything else in the whole mall.
  const main = wished.length > 0 ? wished : aim === "gifts" ? filled.filter((category) => GIFTS.includes(category)) : filled;
  const others = filled.filter((category) => !main.includes(category));
  const extra = aim === "gifts" ? others.filter((category) => GIFTS.includes(category)) : aim === "explore" ? others : [];

  // One store of each category, then the second one of each, so that no category takes all places.
  const inTurn = (from: string[], places: number, fits: (store: S) => boolean): S[] => {
    // With more categories than places, every day begins with another category. The stores then change only after all categories had
    // their turn: if both changed together, a category would always meet the same stores.
    const crowded = from.length > places;
    const queues = turn(from, crowded ? day : 0).map((category) => turn(stores.filter((store) => store.categoryId.slug === category), crowded ? Math.floor(day / from.length) : day).filter(fits));
    const longest = Math.max(0, ...queues.map((queue) => queue.length));
    return Array.from({ length: longest }, (_, round) => queues.flatMap((queue) => queue[round] ?? [])).flat();
  };
  const best = (from: string[], places: number) =>
    (aim === "discounts" ? [...inTurn(from, places, ({ slug }) => onOffer.has(slug)), ...inTurn(from, places, ({ slug }) => !onOffer.has(slug))] : inTurn(from, places, () => true)).slice(0, places);

  const added = best(extra, EXTRA);
  return { stores: [...best(main, MOST_STORES - added.length), ...added], categories: [...main, ...extra] };
}
