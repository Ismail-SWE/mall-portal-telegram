// Counts what happens on the site: how many visits, which stores are opened. Nothing about the visitor is sent, no number, no name and
// no search text; the server only adds to the sums of the day. When this file or the server fails, the pages work as before.
const ADDRESS = "/api/stats";
const PAUSE = 30 * 60 * 1000;
const SEARCH_ENDS = 3000;
const SEND_AFTER = 15_000;
// The server refuses a parcel of more than 60.
const MOST = 50;

// The visitor does not want to be counted, or a program is opening the pages.
const hasCookie = () => /(?:^|; )mm_nostats=1/.test(document.cookie);
const refused = () => hasCookie() || kept("localStorage", "stats:off") === "1";
const silent = () => navigator.webdriver || refused();

// The storage can be closed (private windows). Then the page still works, and only this knowledge is missing.
const keep = (storage, key, value) => {
  try {
    if (value === null) window[storage].removeItem(key);
    else window[storage].setItem(key, value);
  } catch {
    // See above.
  }
};
const kept = (storage, key) => {
  try {
    return window[storage].getItem(key);
  } catch {
    return null;
  }
};

let events = [];
let timer;

function add(event) {
  if (silent()) return;
  events.push(event);
  if (events.length >= MOST) send();
  else timer ??= setTimeout(send, SEND_AFTER);
}

export function send() {
  clearTimeout(timer);
  timer = undefined;
  // Also when the visitor refused a moment ago: what was waiting is thrown away.
  if (silent()) events = [];
  if (events.length === 0) return;
  const parcel = { id: newId(), channel: isMiniApp() ? "miniapp" : "site", lang: document.documentElement.lang, device: device(), events };
  events = [];
  // The browser sends it by itself, also while the page is closing, and nothing on the page waits for it.
  navigator.sendBeacon?.(ADDRESS, new Blob([JSON.stringify(parcel)], { type: "application/json" }));
}

// randomUUID exists only on https and localhost; getRandomValues everywhere.
function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const hex = [...crypto.getRandomValues(new Uint8Array(16))].map((byte, index) => (index === 6 ? (byte & 15) | 64 : index === 8 ? (byte & 63) | 128 : byte).toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
}

// The same sign as in telegram.js.
function isMiniApp() {
  try {
    return Boolean(JSON.parse(kept("sessionStorage", "__telegram__initParams"))?.tgWebAppVersion);
  } catch {
    return false;
  }
}

// By the size of the screen and the finger, not by the name of the device.
function device() {
  if (Math.min(screen.width, screen.height) < 600) return "phone";
  return matchMedia("(pointer: coarse)").matches ? "tablet" : "desktop";
}

const PAGES = ["home", "stores", "map", "journey", "promotions", "about", "help"];
const isSlug = (text) => /^[a-z0-9-]{1,50}$/.test(text ?? "");

// "/uz/stores/gucci" → { page: "store", store: "gucci" }
function pageOf(path) {
  const [, , page = "", slug] = path.split("/");
  // The server opens /uz/Stores too.
  const name = page.toLowerCase() || "home";
  if (name === "stores" && slug) return { page: "store", store: slug };
  return { page: name };
}

function opened() {
  const here = pageOf(location.pathname);
  // Only the time of the last page is kept on the device: after 30 minutes without a page a new visit begins.
  const last = Number(kept("localStorage", "stats:last"));
  const known = Number.isFinite(last) && last > 0;
  // Without a storage: a visit begins where the page before was not ours.
  const inside = known ? Date.now() - last < PAUSE : document.referrer.startsWith(`${location.origin}/`);
  if (!inside) add({ type: "visit", again: known });
  if (!silent()) keep("localStorage", "stats:last", String(Date.now()));
  // One wrong word would make the server refuse the whole parcel.
  if (PAGES.includes(here.page) || isSlug(here.store)) add({ type: "view", ...here });
  if (here.page === "map") add({ type: "map" });
}

// Only the first opening tells about a wish; loading the page again or coming back shows the same thing once more.
const first = () => (performance.getEntriesByType?.("navigation")[0]?.type ?? "navigate") === "navigate";

// What the page before already had in its address: the live search or a tap was counted there, then the visitor pressed the button
// or changed the language.
function hadBefore(name, value) {
  if (!document.referrer.startsWith(`${location.origin}/`)) return false;
  const before = new URL(document.referrer);
  return pageOf(before.pathname).page === pageOf(location.pathname).page && before.searchParams.get(name) === value;
}

// Search. Typing makes many answers; the one that stays for 3 seconds, or that the visitor uses, is one search.
let waiting = null;
let ends;
let lastQ = null;
function endSearch() {
  clearTimeout(ends);
  if (waiting) {
    // The text stays in this page, it is only compared with the next one.
    lastQ = waiting.q;
    add({ type: "search", ...waiting.meaning });
  }
  waiting = null;
}
function searched({ q, meaning }) {
  clearTimeout(ends);
  waiting = null;
  // Another floor or category for the same text is not a new search.
  if (!q || !meaning || q === lastQ) return;
  waiting = { q, meaning };
  ends = setTimeout(endSearch, SEARCH_ENDS);
}

// What Smart Search offered was used: its word, or one of the stores that it showed. Once for each word.
const HINT = "stats:hint";
let hinted = null;
function hint(link, { ctrlKey, metaKey, shiftKey }) {
  const word = document.querySelector("[data-guess]:not([hidden]) [data-word]");
  if (!word || !link.closest("[data-guess], #results .cards")) return;
  // The page of that word opens with a search of its own, which nobody has typed. A new tab would not see the mark.
  if (link === word && !(ctrlKey || metaKey || shiftKey) && !silent()) keep("sessionStorage", HINT, "1");
  if (hinted === word.textContent) return;
  hinted = word.textContent;
  add({ type: "hint" });
}

let lastCategory = null;
function category(slug) {
  if (isSlug(slug) && slug !== lastCategory) add({ type: "category", category: slug });
  lastCategory = slug;
}

function route(go) {
  const store = new URLSearchParams(go).get("store");
  if (isSlug(store) && !routes.has(store)) add({ type: "route", store });
  routes.add(store);
}
// Each store once on a page: tapping two stores in turn is one interest in each.
const routes = new Set();

function catalogue() {
  const now = new URLSearchParams(location.search);
  const results = document.getElementById("results");
  if (!results) return;
  document.addEventListener("search:shown", ({ detail }) => {
    searched(detail);
    category(detail.category);
  });
  const [q, chosen] = [now.get("q"), now.get("category")];
  lastQ = q;
  if (first() && !hadBefore("category", chosen)) category(chosen);
  lastCategory = chosen;
  const offered = kept("sessionStorage", HINT);
  keep("sessionStorage", HINT, null);
  if (results.dataset.meaning && !offered && first() && !hadBefore("q", q)) add({ type: "search", ...JSON.parse(results.dataset.meaning) });
}

// Shopping Journey: begun when the way is shown for the first time, ended on its last page. What was counted already is kept until the
// tab is closed: "gucci,lego" is on its way, "gucci,lego|stopped|done" has ended. Going back from the last page is the same journey.
const JOURNEY = "stats:journey";
function journey() {
  const root = document.getElementById("journey");
  if (!root) return;
  const query = new URLSearchParams(location.search);
  // The form without our script writes "stores" many times.
  const list = (name) => [...new Set(query.getAll(name).join(",").split(","))].filter(isSlug);
  const stores = list("stores").slice(0, 8);
  const done = list("done");
  // The way from "For you" is a new journey, also when another one was left in the middle.
  const suggested = query.has("suggested");
  const key = [...stores].sort().join();
  const mark = kept("sessionStorage", JOURNEY);
  if (root.hasAttribute("data-ended")) {
    if (!mark) return;
    const [, ...ends] = mark.split("|");
    const all = stores.every((slug) => done.includes(slug));
    const end = all ? "done" : "stopped";
    if (ends.includes(end)) return;
    add({ type: "journeyEnd", all });
    keep("sessionStorage", JOURNEY, [key, ...ends, end].join("|"));
  } else if (!root.hasAttribute("data-walking")) {
    // Choosing from the beginning.
    if (stores.length === 0) keep("sessionStorage", JOURNEY, null);
  } else if (root.hasAttribute("data-continued") && !mark) {
    // A QR code opened a new tab: the journey was counted in the one before.
    keep("sessionStorage", JOURNEY, key);
  } else if (stores.length > 0 && done.length === 0 && (!mark || ((mark.includes("|") || suggested) && mark.split("|")[0] !== key))) {
    add({ type: "journeyStart", stores, ...(suggested && { suggested }) });
    keep("sessionStorage", JOURNEY, key);
  }
}

// A promotion is seen when half of it stands on the screen for a second.
function promotions(place) {
  const cards = place.querySelectorAll("[data-promotion]");
  if (cards.length === 0 || !window.IntersectionObserver) return;
  const clocks = new Map();
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        clearTimeout(clocks.get(target));
        if (!isIntersecting) continue;
        clocks.set(target, setTimeout(() => {
          seen.unobserve(target);
          add({ type: "promotion", act: "seen", id: target.dataset.promotion });
        }, 1000));
      }
    },
    { threshold: 0.5 },
  );
  for (const card of cards) seen.observe(card);
}

let mapUsed = false;
document.addEventListener(
  "click",
  (event) => {
    const link = event.target.closest?.("a");
    // On the home page the map only counts when somebody uses it.
    if (!mapUsed && pageOf(location.pathname).page === "home" && event.target.closest?.(".map")) {
      mapUsed = true;
      add({ type: "map" });
    }
    if (!link) return;
    const href = link.getAttribute("href") ?? "";
    hint(link, event);
    const promotion = link.closest("[data-promotion]");
    if (promotion) add({ type: "promotion", act: "opened", id: promotion.dataset.promotion });

    const by = href.startsWith("tel:") ? "phone" : href.startsWith("https://t.me/") ? "telegram" : null;
    // The robot in the corner leads to our bot, not to a store or the mall.
    if (by && !link.closest(".helper")) {
      const shown = link.closest("#map-store") && document.querySelector(".map a[data-go^='store='][aria-current]");
      const store = shown ? new URLSearchParams(shown.dataset.go).get("store") : pageOf(location.pathname).store;
      add({ type: "contact", by, ...(isSlug(store) && { store }) });
    }
  },
  // Before telegram.js and map.js, which may stop the click.
  true,
);

document.addEventListener("map:chosen", ({ detail }) => route(detail));
document.addEventListener("journey:shown", journey);
// for-you.js: the questions of the home page and the section that it has put there.
document.addEventListener("questions", ({ detail }) => add({ type: "questions", ...detail }));
document.addEventListener("for-you:shown", ({ target }) => promotions(target));

// The last moment when a phone surely lets us send: the page is closed, or another app is opened.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "hidden") return;
  endSearch();
  send();
});
addEventListener("pagehide", () => {
  endSearch();
  send();
});
// The page comes back from the browser's memory without running its scripts again.
addEventListener("pageshow", (event) => {
  if (event.persisted) opened();
});

// The switch on the help page and among "My interests" on the home page. The server sets the cookie, because Safari soon deletes what a script writes. Until the cookie is there,
// and in a browser that refuses it, a mark in the storage says the same, so the refusal is true from the first moment.
const choice = document.getElementById("count-me");
if (choice) {
  const button = choice.querySelector("button");
  const failed = choice.querySelector("[data-text]");
  const show = () => button.setAttribute("aria-checked", String(!refused()));
  let busy = false;
  show();
  choice.hidden = false;
  addEventListener("pageshow", show);
  button.addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    failed.textContent = "";
    const count = refused();
    keep("localStorage", "stats:off", count ? null : "1");
    if (!count) {
      // Nothing about earlier visits stays on the device either.
      events = [];
      keep("localStorage", "stats:last", null);
      keep("sessionStorage", JOURNEY, null);
    }
    show();
    const options = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ count }), keepalive: true };
    await fetch(`${ADDRESS}/choice`, options).catch(() => {});
    if (hasCookie()) keep("localStorage", "stats:off", null);
    if (refused() === count) failed.textContent = failed.dataset.text;
    show();
    busy = false;
  });
}

opened();
catalogue();
journey();
promotions(document);
// A link that asked for a store. Without one the map itself shows some store as an example, and nobody has chosen that.
if (first() && document.querySelector(".map a[data-go^='store='][aria-current]")) {
  const store = new URLSearchParams(location.search).get("store");
  if (store && !hadBefore("store", store)) route(`store=${store}`);
}
