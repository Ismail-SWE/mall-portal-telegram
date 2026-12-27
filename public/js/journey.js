// Shopping Journey, quicker: the next step comes into the page without loading it again, and a journey that was closed by accident
// can be continued. Without this file every step is an ordinary link and the choice an ordinary form.
import "./live.js";

const KEY = "journey";
// The one on the screen, while an older one with visits is still offered.
const NEWER = "journey:newer";
// A journey of yesterday is of no use.
const HALF_DAY = 12 * 60 * 60 * 1000;

// Only on this phone, never sent anywhere. The storage can be closed (private windows): then there is simply nothing to continue.
export function saved(now = Date.now(), key = KEY) {
  try {
    const { query, at } = JSON.parse(localStorage.getItem(key));
    return typeof query === "string" && now - at < HALF_DAY ? query : null;
  } catch {
    return null;
  }
}
function save(address, key = KEY) {
  // Where the visitor stood is not kept: only the stores and the visits are.
  const kept = new URLSearchParams(address ?? "");
  kept.delete("at");
  try {
    if (key === KEY) localStorage.removeItem(NEWER);
    if (textOf(kept)) localStorage.setItem(key, JSON.stringify({ query: `?${textOf(kept)}`, at: Date.now() }));
    else localStorage.removeItem(key);
  } catch {
    // See above.
  }
}

let root = document.getElementById("journey");
// A promise while a step is on its way.
let busy;

// Commas as in the addresses of the server.
const textOf = (query) => query.toString().replaceAll("%2C", ",");

// What the page shows now has to be remembered, except when an older journey with visited stores would be lost: that one is offered.
// After a step it is the same journey, also when the only visit was taken back.
function remember(stepped = false) {
  const old = saved();
  const begun = (query) => Boolean(query && new URLSearchParams(query).get("done"));
  if (root.hasAttribute("data-ended")) return save(null);
  if (root.hasAttribute("data-nowhere")) {
    // The camera of the phone has opened this page at a new place, while a journey is waiting: it goes on from here.
    if (old && !stepped) return place(new URLSearchParams(location.search).get("at"));
    return;
  }
  if (root.hasAttribute("data-walking") && (stepped || begun(location.search) || !begun(old))) return save(location.search);
  const offer = root.querySelector("[data-resume]");
  // While the stores of the same journey are being changed there is nothing to go back to.
  if (!old || new URLSearchParams(location.search).has("edit") || !offer) return;
  if (root.hasAttribute("data-walking")) save(location.search, NEWER);
  offer.firstElementChild.href = `${location.pathname}${old}`;
  offer.hidden = false;
}

// The visitor has marked where they stand: the same stores and visits, a new beginning.
async function place(id) {
  while (busy) await busy;
  const here = new URLSearchParams(location.search);
  const continued = !here.has("stores") && (saved(Date.now(), NEWER) ?? saved());
  const query = continued ? new URLSearchParams(continued) : here;
  for (const name of ["floor", "where", "edit", "end"]) query.delete(name);
  query.set("at", id);
  if (!(await open(`${location.pathname}?${textOf(query)}`, Boolean(continued)))) return;
  // An unknown place has no sign, and the page says so itself.
  if (query.has("stores") && root.querySelector(".qr-place")) say(root.dataset.updated.replace("{n}", query.get("done")?.split(",").length ?? 0));
}

// A short message over the page, for a few seconds.
function say(text) {
  document.querySelector(".qr-toast")?.remove();
  const toast = document.createElement("p");
  toast.className = "qr-toast";
  toast.setAttribute("role", "status");
  document.body.append(toast);
  toast.textContent = text;
  setTimeout(() => toast.remove(), 5000);
}

// Only on a phone or a tablet: nobody carries a computer to the wall.
function setUpScan() {
  const possible = matchMedia("(pointer: coarse)").matches && (navigator.mediaDevices?.getUserMedia || window.Telegram?.WebApp);
  for (const button of root.querySelectorAll("[data-scan]")) button.hidden = !possible;
}

// True when the new step is on the screen.
async function open(url, continued = false) {
  if (busy) return false;
  let free;
  busy = new Promise((done) => (free = done));
  const hadStores = root.hasAttribute("data-walking") && !root.hasAttribute("data-nowhere");
  root.setAttribute("aria-busy", "true");
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Journey: ${response.status}`);
    const next = new DOMParser().parseFromString(await response.text(), "text/html").getElementById("journey");
    // Its window goes away with the old step, and the camera must not stay on behind.
    document.getElementById("camera")?.close();
    root.replaceWith(next);
    root = next;
    // For stats.js: not a new journey.
    root.toggleAttribute("data-continued", continued);
    // The steps replace each other: "Back" leaves the journey instead of walking it backwards.
    history.replaceState(history.state, "", url);
    const language = document.getElementById("switch");
    language.href = `${language.pathname}${location.search}`;
    // The keyboard goes on from the next store; the button that was pressed is gone.
    (root.querySelector(".journey-next h2") ?? root.querySelector("h1"))?.focus({ preventScroll: true });
    // The last store was removed: nothing to continue.
    if (hadStores && !new URLSearchParams(location.search).has("stores")) save(null);
    setUpForm();
    setUpScan();
    remember(true);
    // For stats.js.
    document.dispatchEvent(new Event("journey:shown"));
    return true;
  } catch {
    location.assign(url);
    return false;
  } finally {
    busy = undefined;
    free();
    root.removeAttribute("aria-busy");
  }
}

document.addEventListener("click", (event) => {
  if (event.target.closest?.("[data-scan]")) {
    const camera = document.getElementById("camera");
    import("./scan.js").then(({ scan }) => scan(camera, place, say)).catch(() => say(camera.dataset.noCamera));
    return;
  }
  // Beside the window with the question.
  if (event.target.id === "where") return event.target.close();
  const link = event.target.closest?.("#journey a");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  // Finished or cancelled.
  if (link.hasAttribute("data-end")) save(null);
  if (!link.hasAttribute("data-step")) return;
  event.preventDefault();
  if (link.dataset.place) return place(link.dataset.place);
  const question = link.hasAttribute("data-where") && document.getElementById("where");
  if (question) return question.showModal();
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
setUpScan();
remember();
