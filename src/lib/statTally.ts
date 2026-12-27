import type { StatEvent } from "../validators/statBatch.js";

// Turns events into sums. Nothing here reads the database.

// The numbers that are kept for every hour too.
export const HOURLY = ["visits", "views", "searches", "storeOpens", "contacts", "routes", "botAnswers"] as const;

export const BOT_ACTIONS = ["start", "menu", "find", "promotions", "map", "about", "visit", "contact", "language", "help", "category", "store", "search", "journey", "coupons"] as const;
export type BotAction = (typeof BOT_ACTIONS)[number];
// Smart Search: "fixed" = shown the stores of another word, "asked" = only asked "did you mean".
type Help = "fixed" | "asked";
// What the bot has just answered. seen: the promotions in the message, as on a page of the site. opened: the one whose coupon was asked for.
// hint: a store that Smart Search had offered.
export type BotEvent = { type: "bot"; action: BotAction; found?: boolean; help?: Help; hint?: boolean; store?: string; category?: string; seen?: string[]; opened?: string };

// Names that exist in the database. An invented one is left out: otherwise anybody could fill the records with rubbish.
export type Known = { stores: Set<string>; floors: Map<string, string>; categories: Set<string>; promotions: Set<string> };

// "stores.gucci.opens" → 2
export type Sums = Map<string, number>;

// One parcel cannot raise a number by more than this, whatever it says.
const MOST = 20;

export function tally(events: (StatEvent | BotEvent)[], known: Known): Sums {
  const sums: Sums = new Map();
  const add = (name: string, most = MOST) => sums.set(name, Math.min(most, (sums.get(name) ?? 0) + 1));
  const store = (slug: string | undefined, what: string) => slug && known.stores.has(slug) && add(`stores.${slug}.${what}`);
  const category = (slug: string | undefined, what: string) => slug && known.categories.has(slug) && add(`categories.${slug}.${what}`);

  const search = ({ found, help, ...event }: { found: boolean; help?: Help; store?: string; category?: string }) => {
    add("n.searches");
    if (help) add(help === "fixed" ? "n.searchesFixed" : "n.searchesAsked");
    if (!found) return add("n.searchesEmpty");
    store(event.store, "searches");
    category(event.category, "searches");
  };
  const promotion = (id: string, what: "seen" | "opened") => known.promotions.has(id) && add(`promotions.${id}.${what}`);
  const openStore = (slug: string | undefined) => store(slug, "opens") && add("n.storeOpens");

  for (const event of events) {
    switch (event.type) {
      case "visit":
        // A page can begin only one visit.
        add("n.visits", 1);
        if (event.again) add("n.visitsAgain", 1);
        break;
      case "view":
        add("n.views");
        add(`pages.${event.page}`);
        if (event.page === "store") openStore(event.store);
        break;
      case "category":
        category(event.category, "opens");
        break;
      case "search":
        search(event);
        break;
      case "hint":
        add("n.hintsUsed");
        break;
      case "contact":
        add("n.contacts");
        add(event.by === "phone" ? "n.phones" : "n.telegrams");
        store(event.store, "contacts");
        break;
      case "map":
        add("n.maps");
        break;
      case "route":
        if (store(event.store, "routes")) add("n.routes");
        break;
      case "journeyStart": {
        const stores = [...new Set(event.stores)].filter((slug) => known.stores.has(slug)).sort();
        if (stores.length === 0) break;
        add("n.journeys");
        for (const slug of stores) store(slug, "journeys");
        if (new Set(stores.map((slug) => known.floors.get(slug))).size > 1) add("n.journeysTwoFloors");
        if (event.suggested) add("n.journeysSuggested");
        // The whole choice, without the order of walking. statsService.ts keeps only so many different ones for a day.
        if (stores.length > 1) add(`sets.${stores.join("+")}`);
        stores.forEach((one, index) => stores.slice(index + 1).forEach((two) => add(`pairs.${one}+${two}`)));
        break;
      }
      case "journeyEnd":
        add(event.all ? "n.journeysDone" : "n.journeysStopped");
        break;
      case "questions":
        // Each visitor answers once.
        if (event.act !== "answered") add(event.act === "shown" ? "n.questions" : "n.questionsSkipped", 1);
        else {
          add("n.questionsAnswered", 1);
          add(`aims.${event.aim}`, 1);
          for (const slug of event.categories) if (known.categories.has(slug)) add(`categories.${slug}.wishes`, 1);
        }
        break;
      case "promotion":
        promotion(event.id, event.act);
        break;
      case "bot":
        add("n.botAnswers");
        add(`bot.${event.action}`);
        if (event.action === "search") search({ found: event.found ?? false, help: event.help, store: event.store, category: event.category });
        else if (event.action === "store") {
          openStore(event.store);
          if (event.hint) add("n.hintsUsed");
        }
        else if (event.action === "category") category(event.category, "opens");
        // The site counts the claim button as "opened" too, so both mean the same.
        for (const id of new Set(event.seen)) promotion(id, "seen");
        if (event.opened) promotion(event.opened, "opened");
        break;
    }
  }
  return sums;
}

// The same sums with the main numbers repeated for this hour (0 to 23).
export function withHour(sums: Sums, hour: number): Record<string, number> {
  const all = Object.fromEntries(sums);
  for (const name of HOURLY) {
    const sum = sums.get(`n.${name}`);
    if (sum) all[`h.${hour}.${name}`] = sum;
  }
  return all;
}
