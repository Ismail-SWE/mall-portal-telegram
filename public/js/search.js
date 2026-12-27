import { makeHit } from "./store-hit.js";

// Live search on the catalogue page. Without this file the form still works: it opens the same address.
const form = document.getElementById("filters");
const results = document.getElementById("results");
const list = results.querySelector(".cards");
const card = results.querySelector(":scope > template").content.firstElementChild;
const count = results.querySelector("[data-count]");
// Smart Search: "did you mean". Missing when it is switched off.
const guessBox = results.querySelector("[data-guess]");
const hit = guessBox?.querySelector("template").content.firstElementChild;
const errorText = results.querySelector("[data-error]");
const languageSwitch = document.getElementById("switch");
const lang = document.documentElement.lang;

let timer;
let request;

form.addEventListener("input", () => {
  clearTimeout(timer);
  // An answer to the older text must not replace the newer one.
  request?.abort();
  timer = setTimeout(search, 300);
});

// The filters that are filled in, as they appear in the address.
function currentFilters() {
  const filters = new URLSearchParams();
  for (const [name, value] of new FormData(form)) {
    if (value.trim()) filters.set(name, value.trim());
  }
  return filters;
}

async function search() {
  request = new AbortController();
  const { signal } = request;
  const filters = currentFilters();
  try {
    const response = await fetch(`/api/search?${new URLSearchParams([...filters, ["lang", lang]])}`, { signal });
    if (!response.ok) throw new Error(`Search failed: ${response.status}`);
    const { stores, guess, meaning } = await response.json();
    if (signal.aborted) return;
    show(stores, filters, guess);
    // For stats.js.
    document.dispatchEvent(new CustomEvent("search:shown", { detail: { q: filters.get("q"), category: filters.get("category"), meaning } }));
  } catch {
    // The old results stay, and the button still sends the plain form.
    if (!signal.aborted) errorText.textContent = results.dataset.failed;
  }
}

function show(stores, filters, guess) {
  errorText.textContent = "";
  list.replaceChildren(...stores.map(makeCard));
  list.dispatchEvent(new CustomEvent("stores:shown", { bubbles: true }));
  count.textContent = stores.length;
  results.querySelector("[data-empty]").hidden = stores.length > 0 || Boolean(guess);
  if (guessBox) {
    showGuess(guess);
    // A chosen category or floor may be the reason that nothing was found.
    const narrowed = filters.has("category") || filters.has("floor");
    results.querySelector("[data-narrowed]").hidden = !narrowed;
    results.querySelector("[data-unknown]").hidden = narrowed;
  }
  results.querySelector("[data-clear]").hidden = filters.size === 0;

  const query = filters.size ? `?${filters}` : "";
  history.replaceState(history.state, "", location.pathname + query);
  languageSwitch.href = languageSwitch.pathname + query;
}

function showGuess(guess) {
  guessBox.hidden = !guess;
  if (!guess) return;
  for (const name of ["before", "after", "note"]) guessBox.querySelector(`[data-${name}]`).textContent = guess[name];
  const word = guessBox.querySelector("[data-word]");
  word.textContent = guess.text;
  word.href = guess.url;
  guessBox.querySelector("[data-maybe]").replaceChildren(...guess.maybe.map((store) => makeHit(hit, store)));
}

// textContent never runs HTML, so a store name cannot inject code.
function makeCard(store) {
  const item = card.cloneNode(true);
  item.querySelector(".card-link").href = store.url;
  item.querySelector("[data-map]").href = store.mapUrl;
  for (const field of item.querySelectorAll("[data-field]")) field.textContent = store[field.dataset.field];
  for (const box of item.querySelectorAll("[data-optional]")) box.hidden = !store[box.dataset.optional];
  const image = item.querySelector("img");
  if (store.imageUrl) image.src = store.imageUrl;
  else image.remove();
  return item;
}
