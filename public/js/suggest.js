// The list under the search field of the home page: a few stores while the visitor is typing. Without this file, and in a browser
// without popovers, the form still opens the catalogue.
import { makeHit } from "./store-hit.js";

const LEAST = 2;
const MOST = 4;
const box = document.getElementById("suggest");
const form = box.closest("form");
const input = form.querySelector("input");
const word = box.querySelector("[data-word]");
const list = box.querySelector("ul");
const category = box.querySelector("[data-category]");
const row = box.querySelector("template").content.firstElementChild;
const said = document.getElementById("suggest-said");

let timer;
let request;

if ("popover" in HTMLElement.prototype) {
  input.autocomplete = "off";
  input.setAttribute("aria-controls", "suggest");
  input.setAttribute("aria-expanded", "false");
  input.addEventListener("input", () => {
    clearTimeout(timer);
    // An answer to the older text must not open the list for the newer one.
    request?.abort();
    if (input.value.trim().length < LEAST) return close();
    timer = setTimeout(ask, 300);
  });
  form.addEventListener("submit", close);
  form.addEventListener("keydown", move);
  // Somewhere else was tapped, or the focus went on.
  document.addEventListener("pointerdown", ({ target }) => form.contains(target) || close());
  form.addEventListener("focusout", ({ relatedTarget }) => relatedTarget && !form.contains(relatedTarget) && close());
  addEventListener("resize", () => isOpen() && place());
}

const isOpen = () => input.getAttribute("aria-expanded") === "true";

async function ask() {
  request = new AbortController();
  const { signal } = request;
  try {
    const query = new URLSearchParams({ q: input.value.trim(), lang: document.documentElement.lang });
    const response = await fetch(`/api/search?${query}`, { signal });
    if (!response.ok) throw new Error(`Search failed: ${response.status}`);
    const answer = await response.json();
    if (!signal.aborted) show(answer);
  } catch {
    // Too many searches or no network: the button still works, so nothing is said.
    if (!signal.aborted) close();
  }
}

function show({ stores, guess, category: more }) {
  const shown = (stores.length > 0 ? stores : (guess?.maybe ?? [])).slice(0, MOST);
  if (shown.length === 0) return close();
  word.hidden = !guess;
  word.textContent = guess ? guess.before + guess.text + guess.after : "";
  list.replaceChildren(...shown.map((store) => makeHit(row, store)));
  category.hidden = !more;
  if (more) {
    category.href = more.url;
    category.querySelector("span").textContent = more.name;
  }
  said.textContent = [word.textContent, said.dataset.text.replace("{n}", String(shown.length))].filter(Boolean).join(" ");
  if (!isOpen()) box.showPopover();
  input.setAttribute("aria-expanded", "true");
  place();
}

function close() {
  clearTimeout(timer);
  request?.abort();
  said.textContent = "";
  if (!isOpen()) return;
  box.hidePopover();
  input.setAttribute("aria-expanded", "false");
}

// A popover stands above the page and is measured from its beginning, so it scrolls together with the field.
function place() {
  const { left, bottom, width } = form.getBoundingClientRect();
  Object.assign(box.style, { left: `${left + scrollX}px`, top: `${bottom + scrollY + 6}px`, width: `${width}px` });
}

// Arrows go through the list, Escape closes it. Tab works as everywhere: the list stands after the field and the button.
function move(event) {
  if (!isOpen()) return;
  if (event.key === "Escape") {
    // Otherwise the browser also empties the field.
    event.preventDefault();
    close();
    input.focus();
    return;
  }
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (!step) return;
  event.preventDefault();
  const stops = [input, ...box.querySelectorAll("a:not([hidden])")];
  const at = Math.max(0, stops.indexOf(document.activeElement));
  stops[(at + step + stops.length) % stops.length].focus();
}
