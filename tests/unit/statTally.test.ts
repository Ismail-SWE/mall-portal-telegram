import { describe, expect, it } from "vitest";
import { type Known, tally, withHour } from "../../src/lib/statTally.js";
import { statBatch } from "../../src/validators/statBatch.js";

const PROMOTION = "a".repeat(24);
const known: Known = { stores: new Set(["gucci", "lego"]), floors: new Map([["gucci", "1"], ["lego", "2"]]), categories: new Set(["kids"]), promotions: new Set([PROMOTION]) };
const sums = (events: Parameters<typeof tally>[0]) => Object.fromEntries(tally(events, known));

describe("tally", () => {
  it("counts the help of Smart Search beside the searches, and its use not as a search", () => {
    expect(sums([{ type: "search", found: true, help: "fixed" }, { type: "search", found: false, help: "asked" }, { type: "hint" }])).toEqual({
      "n.searches": 2,
      "n.searchesFixed": 1,
      "n.searchesAsked": 1,
      "n.searchesEmpty": 1,
      "n.hintsUsed": 1,
    });
  });

  it("adds up what happened", () => {
    expect(sums([{ type: "visit", again: true }, { type: "view", page: "store", store: "gucci" }, { type: "contact", by: "phone", store: "gucci" }])).toEqual({
      "n.visits": 1, "n.visitsAgain": 1, "n.views": 1, "pages.store": 1, "stores.gucci.opens": 1, "n.storeOpens": 1,
      "n.contacts": 1, "n.phones": 1, "stores.gucci.contacts": 1,
    });
    expect(sums([{ type: "search", found: false }, { type: "search", found: true, category: "kids" }])).toEqual({ "n.searches": 2, "n.searchesEmpty": 1, "categories.kids.searches": 1 });
    expect(sums([{ type: "bot", action: "store", store: "lego" }])).toEqual({ "n.botAnswers": 1, "bot.store": 1, "stores.lego.opens": 1, "n.storeOpens": 1 });
  });

  it("counts a pair of stores the same way in either order", () => {
    const one = sums([{ type: "journeyStart", stores: ["lego", "gucci"] }]);
    expect(one).toEqual(sums([{ type: "journeyStart", stores: ["gucci", "lego", "gucci"] }]));
    expect(one["pairs.gucci+lego"]).toBe(1);
  });

  it("tells a journey on two floors, one from our proposal, and the whole choice of stores", () => {
    expect(sums([{ type: "journeyStart", stores: ["lego", "gucci"], suggested: true }])).toMatchObject({ "n.journeys": 1, "n.journeysTwoFloors": 1, "n.journeysSuggested": 1, "sets.gucci+lego": 1 });
    expect(sums([{ type: "journeyStart", stores: ["lego", "invented"] }])).toEqual({ "n.journeys": 1, "stores.lego.journeys": 1 });
  });

  it("leaves out names that are not in the database", () => {
    expect(sums([{ type: "route", store: "invented" }, { type: "promotion", act: "seen", id: "b".repeat(24) }, { type: "journeyStart", stores: ["constructor"] }])).toEqual({});
  });

  it("counts the two questions, one answer from each visitor", () => {
    const answer = { type: "questions" as const, act: "answered" as const, aim: "gifts" as const, categories: ["kids", "kids", "invented"] };
    expect(sums([{ type: "questions", act: "shown" }, answer, answer])).toEqual({ "n.questions": 1, "n.questionsAnswered": 1, "aims.gifts": 1, "categories.kids.wishes": 1 });
    expect(sums([{ type: "questions", act: "skipped" }])).toEqual({ "n.questionsSkipped": 1 });
  });

  it("counts the promotions of a bot message once each, and only known ones", () => {
    expect(sums([{ type: "bot", action: "promotions", seen: [PROMOTION, PROMOTION, "0".repeat(24)] }])).toEqual({ "n.botAnswers": 1, "bot.promotions": 1, [`promotions.${PROMOTION}.seen`]: 1 });
    expect(sums([{ type: "bot", action: "coupons", opened: PROMOTION }])).toEqual({ "n.botAnswers": 1, "bot.coupons": 1, [`promotions.${PROMOTION}.opened`]: 1 });
  });

  it("does not let one parcel raise a number without end", () => {
    const many = sums(Array.from({ length: 60 }, () => [{ type: "visit" as const, again: false }, { type: "map" as const }]).flat());
    expect(many).toEqual({ "n.visits": 1, "n.maps": 20 });
  });

  it("repeats only the main numbers for the hour", () => {
    expect(withHour(tally([{ type: "view", page: "map" }], known), 17)).toEqual({ "n.views": 1, "pages.map": 1, "h.17.views": 1 });
  });
});

describe("statBatch", () => {
  const parcel = (event: object, more: object = {}) =>
    statBatch.safeParse({ id: "3b241101-e2bb-4255-8caf-4136c566a962", channel: "site", lang: "uz", device: "phone", events: [event], ...more }).success;

  it("refuses anything that is not on the list, above all texts", () => {
    expect(parcel({ type: "map" })).toBe(true);
    expect(parcel({ type: "search", found: true, q: "sharf" })).toBe(false);
    expect(parcel({ type: "map" }, { user: "Ali" })).toBe(false);
    expect(parcel({ type: "map" }, { channel: "bot" })).toBe(false);
    expect(parcel({ type: "route", store: "a.b" })).toBe(false);
    expect(parcel({ type: "route", store: "$inc" })).toBe(false);
    expect(parcel({ type: "questions", act: "answered", aim: "gifts", categories: [] })).toBe(true);
    expect(parcel({ type: "questions", act: "answered", aim: "$inc", categories: [] })).toBe(false);
    expect(parcel({ type: "questions", act: "skipped", aim: "gifts" })).toBe(false);
    expect(parcel({ type: "bot", action: "start" })).toBe(false);
    expect(parcel({ type: "map" }, { events: Array(61).fill({ type: "map" }) })).toBe(false);
  });
});
