// Shopping Journey, quicker: the next step comes into the page without loading it again, and a journey that was closed by accident
// can be continued. Without this file every step is an ordinary link and the choice an ordinary form.
import "./live.js";

const KEY = "journey";
// A journey of yesterday is of no use.
const HALF_DAY = 12 * 60 * 60 * 1000;

// Only on this phone, never sent anywhere. The storage can be closed (private windows): then there is simply nothing to continue.
export function saved(now = Date.now()) {
  try {
    const { query, at } = JSON.parse(localStorage.getItem(KEY));
    return typeof query === "string" && now - at < HALF_DAY ? query : null;
  } catch {
    return null;
  }
}
function save(query) {
  try {
    if (query) localStorage.setItem(KEY, JSON.stringify({ query, at: Date.now() }));
    else localStorage.removeItem(KEY);
  } catch {
    // See above.
  }
}

let root = document.getElementById("journey");
let busy = false;

// What the page shows now has to be remembered, except when an older journey with visited stores would be lost: that one is offered.
// After a step it is the same journey, also when the only visit was taken back.
function remember(stepped = false) {
  const old = saved();
  const begun = (query) => Boolean(query && new URLSearchParams(query).get("done"));
  if (root.hasAttribute("data-ended")) return save(null);
  if (root.hasAttribute("data-walking") && (stepped || begun(location.search) || !begun(old))) return save(location.search);
  const offer = root.querySelector("[data-resume]");
  // While the stores of the same journey are being changed there is nothing to go back to.
  if (!old || new URLSearchParams(location.search).has("edit") || !offer) return;
  offer.firstElementChild.href = `${location.pathname}${old}`;
  offer.hidden = false;
}

async function open(url) {
  if (busy) return;
  busy = true;
  root.setAttribute("aria-busy", "true");
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Journey: ${response.status}`);
    const next = new DOMParser().parseFromString(await response.text(), "text/html").getElementById("journey");
    root.replaceWith(next);
    root = next;
    // The steps replace each other: "Back" leaves the journey instead of walking it backwards.
    history.replaceState(history.state, "", url);
    const language = document.getElementById("switch");
    language.href = `${language.pathname}${location.search}`;
    // The keyboard goes on from the next store; the button that was pressed is gone.
    root.querySelector(".journey-next h2, h1")?.focus({ preventScroll: true });
    // The last store was removed: nothing to continue.
    if (!root.hasAttribute("data-walking")) save(null);
    setUpForm();
    remember(true);
    // For stats.js.
    document.dispatchEvent(new Event("journey:shown"));
  } catch {
    location.assign(url);
  } finally {
    busy = false;
    root.removeAttribute("aria-busy");
  }
}

document.addEventListener("click", (event) => {
  const link = event.target.closest?.("#journey a");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  // Finished or cancelled.
  if (link.hasAttribute("data-end")) save(null);
  if (!link.hasAttribute("data-step")) return;
  event.preventDefault();
  // A link inside the drawing has an object as its href.
  open(new URL(link.getAttribute("href"), location.href).href);
});

// The form for choosing: the count, the limit and a shorter address.
function setUpForm() {
  const form = root.querySelector(".journey-choose");
  if (!form) return;
  const boxes = [...form.querySelectorAll("input[type=checkbox]")];
  const count = form.querySelector("[data-count]");
  const update = () => {
    const chosen = boxes.filter((box) => box.checked).length;
    count.textContent = form.dataset.chosen.replace("{n}", chosen);
    // A ninth store cannot be ticked.
    for (const box of boxes) box.disabled = !box.checked && chosen >= Number(form.dataset.max);
  };
  form.addEventListener("change", update);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const chosen = boxes.filter((box) => box.checked).map((box) => box.value);
    if (chosen.length === 0) {
      count.textContent = form.dataset.nothing;
      return;
    }
    // The form itself would write the name of the field before every store; a short address is easier to share.
    const others = [...form.querySelectorAll("input[type=hidden]")].map((field) => `&${field.name}=${encodeURIComponent(field.value).replaceAll("%2C", ",")}`);
    location.assign(`${form.getAttribute("action")}?stores=${chosen.join(",")}${others.join("")}`);
  });
  update();
}

setUpForm();
remember();
