import { normalize } from "../../lib/normalize.js";

// Search, filters and order for the lists of the admin panel. The lists are short, so this happens in memory,
// and the typed text never becomes part of a database query.

type Params = Record<string, unknown>;

// The filters as an address: "q=nike&sort=name". Empty ones are left out.
export function address(params: Params): string {
  const filled = Object.entries(params).filter(([, value]) => value !== undefined && value !== "");
  return new URLSearchParams(Object.fromEntries(filled.map(([key, value]) => [key, String(value)]))).toString();
}

// "Do'kon", "дўкон" and "dokon" find the same, as on the site. Undefined when there is nothing to search for, also for "'".
export const matcher = (q: string) => {
  const wanted = normalize(q.replace(/\s+/g, " "));
  if (!wanted) return undefined;
  return (...texts: string[]) => texts.some((text) => normalize(text).includes(wanted));
};

const collator = new Intl.Collator("uz", { numeric: true });

// "name" sorts from A to Z, "-name" the other way.
export function sorted<T>(items: T[], sort: string, keys: Record<string, (item: T) => string | number>): T[] {
  const down = sort.startsWith("-");
  const key = keys[down ? sort.slice(1) : sort]!;
  const compare = (a: T, b: T) => {
    const [x, y] = [key(a), key(b)];
    return typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y));
  };
  return items.toSorted((a, b) => (down ? compare(b, a) : compare(a, b)));
}

// The title of a column that sorts: a press sorts by it, a second press turns the order round.
export function column(params: Params & { sort: string }, name: string, text: string) {
  const up = params.sort === name;
  const down = params.sort === `-${name}`;
  return { text, url: `?${address({ ...params, sort: up ? `-${name}` : name })}`, sorted: up ? "ascending" : down ? "descending" : undefined, icon: up ? "up" : "down" };
}

export const options = (list: Record<string, string>, chosen: unknown) =>
  Object.entries(list).map(([value, name]) => ({ value, name, selected: value === chosen }));
