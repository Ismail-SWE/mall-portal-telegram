// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

let parcels;
const events = () => parcels.flatMap((parcel) => parcel.events);

// Opens a page as the browser would: its address, its HTML, then the script.
async function open(address, html = "", { referrer = "", type = "navigate" } = {}) {
  vi.resetModules();
  document.body.innerHTML = html;
  document.documentElement.lang = "uz";
  history.replaceState(null, "", address);
  vi.spyOn(document, "referrer", "get").mockReturnValue(referrer && location.origin + referrer);
  vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ type }]);
  const { send } = await import("../../public/js/stats.js");
  return async () => {
    send();
    // The text of a Blob arrives a moment later.
    await Promise.all(waitingTexts);
    return events();
  };
}
let waitingTexts;

beforeEach(() => {
  parcels = [];
  waitingTexts = [];
  localStorage.clear();
  sessionStorage.clear();
  document.cookie = "mm_nostats=; Max-Age=0; path=/";
  Object.defineProperty(navigator, "webdriver", { value: false, configurable: true });
  navigator.sendBeacon = (address, blob) => {
    expect(address).toBe("/api/stats");
    waitingTexts.push(blob.text().then((text) => parcels.push(JSON.parse(text))));
    return true;
  };
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("one visit for several pages, another one after 30 minutes", async () => {
  expect(await (await open("/uz"))()).toEqual([{ type: "visit", again: false }, { type: "view", page: "home" }]);
  expect(parcels[0]).toMatchObject({ channel: "site", lang: "uz" });
  expect(Object.keys(parcels[0]).sort()).toEqual(["channel", "device", "events", "id", "lang"]);
  parcels = [];
  expect(await (await open("/uz/stores/gucci"))()).toEqual([{ type: "view", page: "store", store: "gucci" }]);
  parcels = [];
  localStorage.setItem("stats:last", String(Date.now() - 31 * 60 * 1000));
  expect((await (await open("/uz/about"))())[0]).toEqual({ type: "visit", again: true });
});

it("knows the Mini App", async () => {
  sessionStorage.setItem("__telegram__initParams", JSON.stringify({ tgWebAppVersion: "8.0" }));
  await (await open("/uz"))();
  expect(parcels[0].channel).toBe("miniapp");
});

it("sends and remembers nothing for a visitor who refused, also what was waiting", async () => {
  const send = await open("/uz");
  document.cookie = "mm_nostats=1; path=/";
  expect(await send()).toEqual([]);
  localStorage.clear();
  expect(await (await open("/uz"))()).toEqual([]);
  expect(localStorage.length).toBe(0);
});

it("a search is one search, not one for each letter, and its text is not sent", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const send = await open("/uz/stores", '<section id="results"></section>');
  const type = (q, meaning, category = null) => document.dispatchEvent(new CustomEvent("search:shown", { detail: { q, category, meaning } }));
  type("gu", { found: true });
  vi.advanceTimersByTime(1000);
  type("gucci", { found: true, store: "gucci" });
  vi.advanceTimersByTime(3000);
  // The same text on another category is the same search.
  type("gucci", { found: true, store: "gucci" }, "women");
  vi.advanceTimersByTime(3000);
  vi.useRealTimers();
  const all = await send();
  expect(all.filter(({ type }) => type === "search")).toEqual([{ type: "search", found: true, store: "gucci" }]);
  expect(all.filter(({ type }) => type === "category")).toEqual([{ type: "category", category: "women" }]);
  expect(JSON.stringify(parcels)).not.toContain('"q"');
});

it("a suggestion that was used is counted once, and its page is not one more search", async () => {
  const guess = '<div data-guess><a data-word href="#">krossovka</a></div><ul class="cards"><li><a id="card" href="#">Nike</a></li></ul>';
  const page = (meaning, inside = "") => `<section id="results" data-meaning='${meaning}'>${inside}</section>`;
  parcels = [];
  const send = await open("/uz/stores?q=krasovka", page('{"found":true,"help":"fixed"}', guess));
  const click = (selector) => document.querySelector(selector).dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  click("#card");
  click("[data-word]");
  const all = await send();
  expect(all.filter(({ type }) => type === "search" || type === "hint")).toEqual([{ type: "search", found: true, help: "fixed" }, { type: "hint" }]);

  parcels = [];
  const next = await (await open("/uz/stores?q=krossovka", page('{"found":true}'), { referrer: "/uz/stores?q=krasovka" }))();
  expect(next.filter(({ type }) => type === "search")).toEqual([]);
  // Only that one page: the next search is a search again.
  parcels = [];
  const later = await (await open("/uz/stores?q=lego", page('{"found":true,"store":"lego"}'), { referrer: "/uz/stores?q=krossovka" }))();
  expect(later.filter(({ type }) => type === "search")).toHaveLength(1);
});

it("a store of an ordinary answer is not a used suggestion", async () => {
  parcels = [];
  const send = await open("/uz/stores?q=nike", '<section id="results"><div data-guess hidden><a data-word></a></div><ul class="cards"><li><a id="card" href="#">Nike</a></li></ul></section>');
  document.querySelector("#card").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  expect((await send()).filter(({ type }) => type === "hint")).toEqual([]);
});

it("the search button after the live search does not count twice", async () => {
  const page = `<section id="results" data-meaning='{"found":true,"store":"gucci"}'></section>`;
  const searches = async (options) => {
    parcels = [];
    return (await (await open("/uz/stores?q=gucci", page, options))()).filter(({ type }) => type === "search").length;
  };
  expect(await searches({ referrer: "/uz" })).toBe(1);
  expect(await searches({ referrer: "/uz/stores?q=gucci" })).toBe(0);
  expect(await searches({ type: "reload" })).toBe(0);
});

it("counts the buttons of a store and of a promotion, not the robot's link to the bot", async () => {
  const send = await open(
    "/uz/stores/gucci",
    `<a id="call" href="tel:+998901234567">1</a><a id="chat" href="https://t.me/gucci">2</a><details class="helper"><a id="robot" href="https://t.me/MohirMall_bot">3</a></details>
     <article data-promotion="${"a".repeat(24)}"><a id="offer" href="#">4</a></article>`,
  );
  document.addEventListener("click", (event) => event.preventDefault());
  for (const id of ["call", "chat", "robot", "offer"]) document.getElementById(id).click();
  expect((await send()).slice(2)).toEqual([
    { type: "contact", by: "phone", store: "gucci" },
    { type: "contact", by: "telegram", store: "gucci" },
    { type: "promotion", act: "opened", id: "a".repeat(24) },
  ]);
});

it("counts the way to a store once on a page", async () => {
  const send = await open("/uz/map", "");
  for (const go of ["store=gucci", "store=lego", "store=gucci", "floor=1&room=bank"]) document.dispatchEvent(new CustomEvent("map:chosen", { detail: go }));
  expect((await send()).filter(({ type }) => type === "route")).toEqual([{ type: "route", store: "gucci" }, { type: "route", store: "lego" }]);
});

it("Shopping Journey: one beginning, one end", async () => {
  const journeys = async (address, attribute) => {
    parcels = [];
    return (await (await open(address, `<div id="journey" ${attribute}></div>`))()).filter(({ type }) => type.startsWith("journey"));
  };
  expect(await journeys("/uz/journey?stores=gucci,lego&from=1", "data-walking")).toEqual([{ type: "journeyStart", stores: ["gucci", "lego"] }]);
  expect(await journeys("/uz/journey?stores=dior,lego&from=1&suggested=1", "data-walking")).toEqual([{ type: "journeyStart", stores: ["dior", "lego"], suggested: true }]);
  expect(await journeys("/uz/journey?stores=dior,lego&from=1&suggested=1", "data-walking")).toEqual([]);
  expect(await journeys("/uz/journey?stores=gucci,lego&from=1&suggested=1", "data-walking")).toEqual([{ type: "journeyStart", stores: ["gucci", "lego"], suggested: true }]);
  // Another store, the page again, a visited store: the same journey.
  expect(await journeys("/uz/journey?stores=gucci,lego,dior&from=1", "data-walking")).toEqual([]);
  expect(await journeys("/uz/journey?stores=gucci,lego&done=lego&from=1", "data-walking")).toEqual([]);
  expect(await journeys("/uz/journey?stores=gucci,lego&done=lego,gucci", "data-ended")).toEqual([{ type: "journeyEnd", all: true }]);
  expect(await journeys("/uz/journey?stores=gucci,lego&done=lego,gucci", "data-ended")).toEqual([]);
  // Back from the last page and forward again.
  expect(await journeys("/uz/journey?stores=gucci,lego", "data-walking")).toEqual([]);
  expect(await journeys("/uz/journey?stores=gucci,lego&done=gucci,lego", "data-ended")).toEqual([]);
  // A new choice from the beginning; stopped before the last store, then finished after all.
  await journeys("/uz/journey", "");
  await journeys("/uz/journey?stores=gucci,lego", "data-walking");
  expect(await journeys("/uz/journey?stores=gucci,lego&done=lego&end=1", "data-ended")).toEqual([{ type: "journeyEnd", all: false }]);
  expect(await journeys("/uz/journey?stores=gucci,lego&done=lego", "data-walking")).toEqual([]);
  expect(await journeys("/uz/journey?stores=gucci,lego&done=lego,gucci", "data-ended")).toEqual([{ type: "journeyEnd", all: true }]);
});

it("a journey that goes on in a new tab after a QR code is not counted as a new one, but its end is", async () => {
  const journeys = async (address, attribute) => {
    parcels = [];
    return (await (await open(address, `<div id="journey" ${attribute}></div>`))()).filter(({ type }) => type.startsWith("journey"));
  };
  sessionStorage.clear();
  expect(await journeys("/uz/journey?stores=gucci,lego&at=1-03", "data-walking data-continued")).toEqual([]);
  expect(await journeys("/uz/journey?stores=gucci,lego&done=lego,gucci", "data-ended")).toEqual([{ type: "journeyEnd", all: true }]);
});

it("the page works when the storage is closed and the browser knows no beacon", async () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("closed");
  });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("closed");
  });
  navigator.sendBeacon = undefined;
  const send = await open("/uz");
  await expect(send()).resolves.toEqual([]);
});

it("an odd address does not spoil the parcel", async () => {
  expect((await (await open("/uz/Stores?category=X!", '<section id="results"></section>'))()).slice(1)).toEqual([{ type: "view", page: "stores" }]);
});

const SWITCH = '<p id="count-me" hidden><button role="switch" aria-checked="true"></button><span data-text="not kept"></span></p>';
const button = () => document.querySelector("#count-me button");
const press = async (answer) => {
  const asked = (globalThis.fetch = vi.fn(async (_address, { body }) => answer(JSON.parse(body))));
  button().click();
  const atOnce = button().getAttribute("aria-checked");
  await new Promise((done) => setTimeout(done));
  return { asked, atOnce };
};

it("the switch refuses at once and forgets what this file kept, then joins again", async () => {
  const collect = await open("/uz/help", SWITCH);
  expect(document.querySelector("#count-me").hidden).toBe(false);
  // The visitor leaves before the server has answered.
  const { asked, atOnce } = await press(() => {
    dispatchEvent(new Event("pagehide"));
    document.cookie = "mm_nostats=1; path=/";
  });
  expect(asked.mock.calls[0][0]).toBe("/api/stats/choice");
  expect(asked.mock.calls[0][1]).toMatchObject({ body: '{"count":false}', keepalive: true });
  expect([atOnce, button().getAttribute("aria-checked")]).toEqual(["false", "false"]);
  expect(localStorage.length).toBe(0);
  expect(await collect()).toEqual([]);
  await press(({ count }) => void (count && (document.cookie = "mm_nostats=; Max-Age=0; path=/")));
  expect(button().getAttribute("aria-checked")).toBe("true");
});

it("a refusal holds also when the cookie could not be set", async () => {
  await open("/uz/help", SWITCH);
  await press(() => Promise.reject(new Error("offline")));
  expect(button().getAttribute("aria-checked")).toBe("false");
  expect(await (await open("/uz"))()).toEqual([]);
});

it("the switch does not pretend: a refusal that cannot be taken back stays and says why", async () => {
  document.cookie = "mm_nostats=1; path=/";
  await open("/uz/help", SWITCH);
  await press(() => Promise.reject(new Error("offline")));
  expect(button().getAttribute("aria-checked")).toBe("false");
  expect(document.querySelector("[data-text]").textContent).toBe("not kept");
});

it("the questions of the home page, and the promotions that arrive later", async () => {
  let look;
  vi.stubGlobal("IntersectionObserver", class { constructor(callback) { look = callback; } observe() {} unobserve() {} });
  const sent = await open("/uz", '<div id="late"></div>');
  document.dispatchEvent(new CustomEvent("questions", { detail: { act: "answered", aim: "gifts", categories: ["kids"] } }));
  const place = document.getElementById("late");
  place.innerHTML = `<p data-promotion="${"a".repeat(24)}"></p>`;
  vi.useFakeTimers();
  place.dispatchEvent(new Event("for-you:shown", { bubbles: true }));
  look([{ target: place.firstChild, isIntersecting: true }]);
  vi.advanceTimersByTime(1000);
  vi.useRealTimers();
  vi.unstubAllGlobals();
  expect((await sent()).slice(2)).toEqual([
    { type: "questions", act: "answered", aim: "gifts", categories: ["kids"] },
    { type: "promotion", act: "seen", id: "a".repeat(24) },
  ]);
});
