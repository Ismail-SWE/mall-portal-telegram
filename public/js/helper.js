// The robot in the corner (views/partials/helper.hbs). Opening it needs no script; this file adds the greeting and the closing.
const helper = document.querySelector(".helper");
const hello = helper.querySelector(".helper-hello");
const button = helper.querySelector("summary");

// Inside Telegram the visitor is already where this button leads (the same signs as in telegram-ready.hbs).
if (window.TelegramWebviewProxy || (window.external && "notify" in window.external) || window.parent !== window) {
  helper.querySelector("[data-telegram]")?.remove();
}

// On the home page the robot waits until the visitor has scrolled a little, and is away again at the top.
if (helper.hasAttribute("data-late")) {
  const place = () => helper.toggleAttribute("data-away", scrollY < 120);
  place();
  helper.removeAttribute("data-late");
  addEventListener("scroll", place, { passive: true });
}

// The greeting stays until the robot is opened once, then it is gone until the tab is closed.
const seen = () => sessionStorage.getItem("helper") === "seen";
hello.hidden = seen();

// It would cover the phone number and the bot in the last lines of the page, so it is away while they are on the screen.
const contacts = document.querySelector(".contacts");
if (contacts) new IntersectionObserver(([entry]) => { hello.hidden = seen() || entry.isIntersecting; }).observe(contacts);

helper.addEventListener("toggle", () => {
  if (!helper.open) return;
  hello.hidden = true;
  sessionStorage.setItem("helper", "seen");
});

document.addEventListener("click", (event) => {
  // A link closes it too: the way to a place may be on this same page.
  if (!helper.contains(event.target) || event.target.closest(".helper-panel a")) helper.open = false;
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !helper.open) return;
  helper.open = false;
  button.focus();
});
