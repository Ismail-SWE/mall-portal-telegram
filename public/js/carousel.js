// The store in the centre is large, its neighbours are smaller. The browser itself does the scrolling and
// the swipe; this file only sets the sizes and runs the two buttons.
const carousel = document.getElementById("carousel");
const track = carousel.querySelector(".carousel-track");
const items = [...track.children];
const [previous, next] = carousel.querySelectorAll("button");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

let centre = 0;
let waiting = false;

// How far to scroll so that this item stands in the centre.
const place = (index) => items[index].offsetLeft + items[index].offsetWidth / 2 - track.clientWidth / 2;

function draw() {
  waiting = false;
  const width = items[0].offsetWidth;
  const first = place(0);
  // 0 = the first store is in the centre, 1.5 = halfway between the second and the third.
  const position = (track.scrollLeft - first) / width;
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

track.addEventListener("scroll", redraw, { passive: true });
calm.addEventListener("change", redraw);
new ResizeObserver(redraw).observe(track);
// The Tab key brings its store to the centre. A mouse click does not: the card would move away from the pointer.
track.addEventListener("focusin", (event) => {
  if (!event.target.matches(":focus-visible")) return;
  // One frame later, because the browser first scrolls to the focused link by itself.
  requestAnimationFrame(() => show(items.indexOf(event.target.closest("li"))));
});
previous.addEventListener("click", () => show(centre - 1));
next.addEventListener("click", () => show(centre + 1));

previous.parentElement.hidden = items.length < 2;
// Start with neighbours on both sides.
track.scrollLeft = place(Math.min(2, items.length - 1));
draw();
