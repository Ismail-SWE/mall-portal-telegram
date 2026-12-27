// "My coupons" inside Telegram. In an ordinary browser this file changes nothing: the page then says how to go on in Telegram.
// Who the visitor is says only Telegram's signed text; the server checks it with every question (src/lib/telegramAuth.ts).
import { journeyWith } from "./journey-saved.js";
import { pinAt, STEP_MS } from "./coupon-pin.js";

const root = document.getElementById("coupons");
const { lang } = root.dataset;
const LOOK_EVERY_MS = 8000;
// The customer does not stand at the till longer than this.
const LOOKS = 40;

// Kept by views/inline/telegram-start.js when the Mini App was opened.
function signedText() {
  try {
    return JSON.parse(sessionStorage.getItem("__telegram__initParams"))?.tgWebAppData ?? "";
  } catch {
    return "";
  }
}

const query = new URLSearchParams(location.search);
const signed = signedText();
const bot = root.querySelector("[data-bot]")?.href;
// Our clock and the one of the server: the digits must be the ones of the server.
let ahead = 0;

async function ask(promotionId) {
  const response = await fetch(`/api/coupons?lang=${lang}`, {
    method: promotionId ? "POST" : "GET",
    headers: { Authorization: `tma ${signed}`, ...(promotionId && { "Content-Type": "application/json" }) },
    body: promotionId && JSON.stringify({ promotionId }),
    signal: AbortSignal.timeout(12_000),
  });
  const answer = await response.json();
  if (response.status === 401) return { signedOut: true };
  if (!response.ok) throw new Error(`Coupons: ${response.status}`);
  ahead = answer.now - Date.now();
  return answer;
}

/* Drawing. Texts are put in as texts, never as markup. */

const copy = (id) => document.getElementById(id).content.cloneNode(true);

function fill(part, coupon) {
  for (const place of part.querySelectorAll("[data-text]")) {
    const text = coupon[place.dataset.text];
    // A stub without a percentage keeps its picture.
    if (text) place.textContent = text;
    else if (!place.querySelector("svg")) (place.closest("li:not(:has(.stub))") ?? place).remove();
  }
  return part;
}

function message(text, link) {
  const part = copy("message");
  part.querySelector("p").textContent = text;
  const button = part.querySelector("a");
  if (link) {
    button.textContent = link.text;
    button.href = link.href;
  } else button.remove();
  root.replaceChildren(part);
}

function showList(coupons) {
  if (coupons.length === 0) return root.replaceChildren(copy("empty"));
  const part = copy("list");
  for (const group of part.querySelectorAll("[data-group]")) {
    const own = coupons.filter(({ state }) => (state === "active") === (group.dataset.group === "active"));
    if (own.length === 0) group.remove();
    for (const coupon of own) {
      const stub = fill(copy("stub"), coupon);
      const link = stub.querySelector("a");
      link.href = `/${lang}/coupons?coupon=${coupon.id}`;
      link.classList.toggle("old", coupon.state !== "active");
      group.querySelector("ul").append(stub);
    }
  }
  root.replaceChildren(part);
}

const showCount = (coupons) => {
  const active = coupons.filter(({ state }) => state === "active").length;
  document.querySelector("[data-count]").textContent = active || "";
};

let encode;
async function drawCode(coupon) {
  const pin = await pinAt(coupon.key, Date.now() + ahead);
  const digits = root.querySelector("[data-pin]");
  // The digits first: they are enough for the till, also when the file for the picture did not arrive.
  if (digits) digits.textContent = pin;
  const { encodeQR } = await (encode ??= import("/vendor/qr-0.7.2/index.js").catch((error) => {
    encode = undefined;
    throw error;
  }));
  const svg = root.querySelector(".ticket-qr");
  if (!svg) return;
  const rows = encodeQR(`${location.origin}/cashier#${coupon.code}${pin}`, "raw", { ecc: "medium", border: 2 });
  svg.setAttribute("viewBox", `0 0 ${rows.length} ${rows.length}`);
  svg.querySelector("path").setAttribute("d", rows.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ""))).join(""));
}

let beat;
function showTicket(coupon) {
  clearInterval(beat);
  const part = fill(copy("ticket"), coupon);
  const live = coupon.state === "active";
  part.querySelector(".ticket").classList.toggle("over", !live);
  part.querySelector(live ? ".ticket-over" : ".ticket-live").remove();
  const map = part.querySelector("[data-map]");
  if (coupon.mapUrl) map.href = coupon.mapUrl;
  else map.remove();
  const journey = part.querySelector("[data-journey]");
  // The way to a till where the coupon does not work any more is of no use.
  if (journey && coupon.slug && live) journey.href = `/${lang}/journey${journeyWith(coupon.slug)}`;
  else journey?.remove();
  root.replaceChildren(part);
  if (!live) return;

  let shown;
  const tick = () => {
    const now = Date.now() + ahead;
    const step = Math.floor(now / STEP_MS);
    root.querySelector(".ticket-time i").style.transform = `scaleX(${1 - (now % STEP_MS) / STEP_MS})`;
    if (step === shown) return;
    shown = step;
    drawCode(coupon).catch(() => (shown = undefined));
  };
  tick();
  beat = setInterval(tick, 1000);
  watch(coupon);
}

// The cashier has confirmed: the customer sees it on the own phone without touching anything.
let look;
function watch(coupon, left = LOOKS) {
  clearTimeout(look);
  if (left === 0) return;
  look = setTimeout(async () => {
    if (document.hidden) return; // Goes on when the page is seen again.
    // No connection at the till is not a fault: the digits work without it.
    const answer = await ask().catch(() => null);
    const same = answer?.coupons?.find(({ id }) => id === coupon.id);
    if (!same || same.state === "active") return watch(coupon, left - 1);
    showCount(answer.coupons);
    showTicket(same);
  }, LOOK_EVERY_MS);
}

/* The page */

async function open() {
  root.setAttribute("aria-busy", "true");
  const promotionId = query.get("promotion");
  try {
    const answer = await ask(promotionId);
    if (answer.signedOut) return message(root.dataset.old, bot && { text: root.dataset.reopen, href: bot });
    showCount(answer.coupons);
    const id = answer.id ?? query.get("coupon");
    // Coming back to this page must show the coupon and not ask for a new one.
    if (answer.id) history.replaceState(history.state, "", `?coupon=${answer.id}`);
    const coupon = answer.coupons.find((item) => item.id === id);
    if (coupon) showTicket(coupon);
    else if (promotionId) message(root.dataset[answer.result], { text: document.querySelector(".switch a").textContent, href: `/${lang}/promotions` });
    else showList(answer.coupons);
  } catch {
    message(root.dataset.failed, { text: root.dataset.again, href: location.href });
  } finally {
    root.removeAttribute("aria-busy");
  }
}

if (signed) {
  root.replaceChildren();
  open();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && root.querySelector(".ticket-live")) open();
  });
}
