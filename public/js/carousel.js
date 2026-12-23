// The card in the centre is large, its neighbours are smaller. The browser itself does the scrolling and the
// swipe; this file sets the sizes, runs the buttons and moves the row by itself while nobody is using it.
import { mayMove, paused } from "./live.js";

const FIRST_MOVE = 1000;
const NEXT_MOVE = 2000;
const AFTER_TOUCH = 5000;

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const canHover = matchMedia("(hover: hover)").matches;
const all = [...document.querySelectorAll(".carousel")];
// Carousels on the screen now. Only the upper one moves: two moving rows would be too much.
const onScreen = new Set();
const wakeUps = [];

function start(carousel) {
  const track = carousel.querySelector(".carousel-track");
  const items = [...track.children];
  const [previous, next] = carousel.querySelectorAll("[data-step]");
  let centre = 0;
  let waiting = false;
  let timer;
  let touching = false;
  let direction = 1;

  // How far to scroll so that this item stands in the centre.
  const place = (index) => items[index].offsetLeft + items[index].offsetWidth / 2 - track.clientWidth / 2;

  function draw() {
    waiting = false;
    // 0 = the first card is in the centre, 1.5 = halfway between the second and the third.
    const position = (track.scrollLeft - place(0)) / items[0].offsetWidth;
    centre = Math.min(items.length - 1, Math.max(0, Math.round(position)));

    items.forEach((item, index) => {
      const distance = Math.max(-3, Math.min(3, index - position));
      const away = Math.abs(distance);
      // A smaller card leaves an empty space, so it also moves towards the centre.
      // The card moves, not the item: the browser uses the item to decide where to stop.
      item.firstElementChild.style.transform = calm.matches
        ? ""
        : `translateX(${-Math.sign(distance) * away * away * 6}%) scale(${1 - Math.min(away, 2) * 0.14})`;
      item.toggleAttribute("data-centre", index === centre);
    });
    previous.disabled = centre === 0;
    next.disabled = centre === items.length - 1;
  }

  // At most one drawing per frame, however often the browser reports the scroll.
  function redraw() {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(draw);
  }

  const show = (index) => track.scrollTo({ left: place(index), behavior: calm.matches ? "auto" : "smooth" });

  // Nobody is reading, touching or tabbing through the cards, and the visitor can see them.
  const free = () =>
    mayMove &&
    !paused &&
    !touching &&
    !document.hidden &&
    all.find((one) => onScreen.has(one)) === carousel &&
    !(canHover && carousel.matches(":hover")) &&
    !track.querySelector(":focus-visible");

  // Every use of the carousel starts the waiting time again.
  function wait(time) {
    clearTimeout(timer);
    if (!free()) return;
    timer = setTimeout(() => {
      if (!free()) return;
      // At the end it turns back instead of jumping to the start.
      if (centre === items.length - 1) direction = -1;
      if (centre === 0) direction = 1;
      show(centre + direction);
      wait(NEXT_MOVE);
    }, time);
  }

  track.addEventListener("scroll", redraw, { passive: true });
  calm.addEventListener("change", redraw);
  new ResizeObserver(redraw).observe(track);

  // The Tab key brings its card to the centre. A mouse click does not: the card would move away from the pointer.
  track.addEventListener("focusin", (event) => {
    if (!event.target.matches(":focus-visible")) return;
    clearTimeout(timer);
    // One frame later, because the browser first scrolls to the focused link by itself.
    requestAnimationFrame(() => show(items.findIndex((item) => item.contains(event.target))));
  });
  track.addEventListener("focusout", () => setTimeout(() => wait(NEXT_MOVE)));
  track.addEventListener("touchstart", () => ((touching = true), clearTimeout(timer)), { passive: true });
  for (const name of ["touchend", "touchcancel"]) {
    track.addEventListener(name, () => ((touching = false), wait(AFTER_TOUCH)));
  }
  carousel.addEventListener("mouseenter", () => canHover && clearTimeout(timer));
  carousel.addEventListener("mouseleave", () => wait(NEXT_MOVE));
  previous.addEventListener("click", () => (show(centre - 1), wait(AFTER_TOUCH)));
  next.addEventListener("click", () => (show(centre + 1), wait(AFTER_TOUCH)));
  wakeUps.push(() => wait(FIRST_MOVE));

  previous.parentElement.hidden = items.length < 2;
  // Start with neighbours on both sides.
  track.scrollLeft = place(Math.min(Number(carousel.dataset.start), items.length - 1));
  draw();
}

all.forEach(start);

const wakeAll = () => wakeUps.forEach((wake) => wake());
document.addEventListener("pause:changed", wakeAll);
document.addEventListener("visibilitychange", wakeAll);
const observer = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries) onScreen[isIntersecting ? "add" : "delete"](target);
    wakeAll();
  },
  { threshold: 0.6 },
);
for (const carousel of all) observer.observe(carousel);
