// "For you" on the home page: two questions on the first visit, the section made from the answers, and "My interests" to change or
// delete them. The answers stay in this browser. Without this file the home page is complete, only the same for everybody.
import { calm } from "./live.js";

const KEY = "interests";
const HASH = "#my-interests";
const section = document.getElementById("for-you");
const inside = section.querySelector(".for-you-inside");
const questions = document.getElementById("questions");
const interests = document.getElementById("interests");
const said = document.getElementById("interests-said");

// { aim: "gifts", categories: ["kids"] }, { skipped: true } when the visitor did not want to answer, null when nobody has asked yet.
function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.skipped) return { skipped: true };
    return typeof saved?.aim === "string" && Array.isArray(saved.categories) ? saved : null;
  } catch {
    return null;
  }
}
// false when the browser keeps nothing (a private window).
function save(answers) {
  try {
    localStorage.setItem(KEY, JSON.stringify(answers));
    return true;
  } catch {
    return false;
  }
}
const tell = (detail) => document.dispatchEvent(new CustomEvent("questions", { detail }));

// Only the few visitors who need them pay for these styles.
let styles;
const loadStyles = () =>
  (styles ??= new Promise((done, failed) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = section.dataset.styles;
    link.onload = done;
    link.onerror = () => {
      styles = undefined;
      link.remove();
      failed(new Error("No styles"));
    };
    document.head.append(link);
  }));

let latest = 0;
async function show(answers) {
  const mine = ++latest;
  if (!answers?.aim) {
    section.hidden = true;
    return;
  }
  // The order of ticking must not make another address: the same answers have one kept copy.
  const query = new URLSearchParams({ aim: answers.aim, categories: [...answers.categories].sort().join() });
  try {
    const [response] = await Promise.all([fetch(`${section.dataset.url}?${query}`), loadStyles()]);
    if (!response.ok) throw new Error(`For you: ${response.status}`);
    const page = new DOMParser().parseFromString(await response.text(), "text/html");
    // Changed again meanwhile.
    if (mine !== latest) return;
    inside.replaceChildren(...page.body.children);
    section.hidden = false;
    inside.dispatchEvent(new Event("for-you:shown", { bubbles: true }));
  } catch {
    // No answer: the home page stays as it is for everybody.
    if (mine === latest) section.hidden = true;
  }
}

// The section stands under the banner, so after an answer the page goes there: otherwise it would look as if nothing had happened.
async function showNow(answers) {
  await show(answers);
  if (section.hidden) return;
  // Also for a screen reader: it reads the name of what has just appeared.
  document.getElementById("for-you-title").focus({ preventScroll: true });
  section.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
}

const chosen = (form) => [...form.querySelectorAll("[name=category]:checked")].map((box) => box.value);
const outside = (dialog, event) => {
  if (event.target !== dialog) return false;
  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
};

// The two questions.
let aim = null;
const steps = questions.querySelectorAll("[data-step]");
function step(number) {
  steps.forEach((part) => part.toggleAttribute("hidden", part.dataset.step !== String(number)));
  questions.setAttribute("aria-labelledby", `question-${number}`);
  document.getElementById(`question-${number}`).focus();
}
function skip() {
  if (!questions.open) return;
  questions.close();
  save({ skipped: true });
  tell({ act: "skipped" });
}
questions.addEventListener("click", (event) => {
  const button = event.target.closest("[data-aim]");
  if (button) {
    aim = button.dataset.aim;
    for (const other of questions.querySelectorAll("[data-aim]")) other.setAttribute("aria-pressed", String(other === button));
    step(2);
  } else if (event.target.closest("[data-back]")) step(1);
  else if (event.target.closest("[data-skip]") || outside(questions, event)) skip();
});
// The Escape key, and the Back button of an Android phone.
questions.addEventListener("cancel", (event) => {
  event.preventDefault();
  skip();
});
questions.querySelector("form").addEventListener("submit", (event) => {
  event.preventDefault();
  const answers = { aim, categories: chosen(event.target) };
  questions.close();
  save(answers);
  tell({ act: "answered", ...answers });
  showNow(answers);
});

async function ask() {
  await loadStyles();
  // Somebody who has begun to type, or who has opened something else, is not interrupted. The next visit asks.
  if (read() || interests.open || document.querySelector(".helper[open], dialog[open], .map[data-picking]") || document.activeElement?.matches("input")) return;
  questions.showModal();
  tell({ act: "shown" });
}

// "My interests".
async function openInterests() {
  await loadStyles();
  if (interests.open || questions.open) return;
  const now = read();
  for (const box of interests.querySelectorAll("[name=aim]")) box.checked = box.value === now?.aim;
  for (const box of interests.querySelectorAll("[name=category]")) box.checked = Boolean(now?.categories?.includes(box.value));
  interests.querySelector("[data-delete]").hidden = !now?.aim;
  interests.showModal();
}
// Kept instead of the answers, so that the questions do not come back.
function forget() {
  save({ skipped: true });
  said.textContent = "";
  show(null);
}
interests.querySelector("form").addEventListener("submit", (event) => {
  event.preventDefault();
  const categories = chosen(interests);
  const picked = interests.querySelector("[name=aim]:checked")?.value;
  interests.close();
  // Nothing chosen at all is the same as no interests.
  if (!picked && categories.length === 0) return forget();
  const answers = { aim: picked ?? "shopping", categories };
  save(answers);
  showNow(answers);
});
interests.addEventListener("click", (event) => {
  if (event.target.closest("[data-close]") || outside(interests, event)) interests.close();
  if (!event.target.closest("[data-delete]")) return;
  interests.close();
  forget();
  said.textContent = said.dataset.deleted;
  // The link that opened the window may be gone together with the section.
  if (!document.activeElement || document.activeElement === document.body || section.contains(document.activeElement)) said.focus();
});
document.addEventListener("click", (event) => {
  const link = event.target.closest?.(`a[href$="${HASH}"]`);
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || !interests.showModal) return;
  event.preventDefault();
  openInterests().catch(() => {});
});

show(read());
// The page comes back from the browser's memory, or another tab has changed the answers: a deleted interest must not stay on the screen.
addEventListener("pageshow", (event) => {
  if (event.persisted) show(read());
});
addEventListener("storage", (event) => {
  if (event.key === KEY) show(read());
});
if (location.hash === HASH) {
  // Taken out of the address: loading the page again must not open the window again.
  history.replaceState(history.state, "", location.pathname + location.search);
  if (interests.showModal) openInterests().catch(() => {});
} else if (!read() && questions.showModal && save(null) && !/bot|crawl|spider/i.test(navigator.userAgent)) {
  // After the page with its pictures is complete, so the question makes nothing slower.
  const later = () => setTimeout(() => ask().catch(() => {}), 1200);
  if (document.readyState === "complete") later();
  else addEventListener("load", later, { once: true });
}
