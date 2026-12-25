// Quicker map: choosing a store or a room without loading the page again, and zoom. Without this file every place is still a link.
// "root" is what holds the map: the whole map page, or a box on the home page (home-map.js), where the address stays as it is.
import "./live.js";

// On a phone the robot (helper.hbs) stands where the zoom buttons and the card pass by: it steps aside while one of them is
// in the lower part of the screen. One watcher for the page: on the home page another floor brings new buttons and a new card.
const low = new Set();
let watch;
function robotStepsAside(...parts) {
  watch ??= new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) low[isIntersecting ? "add" : "delete"](target);
      document.body.toggleAttribute("data-map-buttons", low.size > 0);
    },
    { rootMargin: "-65% 0px 0px" },
  );
  for (const part of parts) watch.observe(part);
}

export function setUpMap(root) {
  const view = root.querySelector(".map-view");
  const plan = view.querySelector(".plan");
  const pin = plan.querySelector(".map-pin");
  const way = plan.querySelector(".route");
  const wayLegend = root.querySelector(".legend-route");
  const details = root.querySelector("#map-store");
  const card = root.querySelector(".map-card");
  const close = card.querySelector(".map-close");
  const wide = matchMedia("(min-width: 60rem)");
  const languageSwitch = document.getElementById("switch");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Where an entrance or an escalator stands in the drawing.
  const begins = (number) => plan.querySelector(`a[data-from="${number}"]`).parentNode.closest("[data-x]").dataset.x;

  // Moves the drawing sideways to a place; the zoom below fills it in.
  let lookAt = () => {};

  // Choosing a store or a room. "go" is the end of its address: "store=dior", "floor=1&room=bank".
  let chosen = root.querySelector("a[data-go][aria-current]")?.dataset.go;
  // "1" or "2" after the visitor has said where they are; until then every way begins at the nearer entrance or escalator.
  let from = root.querySelector(".map").dataset.from;
  const inPlan = (go) => [...plan.querySelectorAll("a[data-go]")].find((link) => link.dataset.go === go);

  function choose(go) {
    const template = [...root.querySelectorAll("template[data-details]")].find((item) => item.dataset.details === go);
    if (!template) return false;

    for (const link of root.querySelectorAll("a[data-go]")) {
      if (link.dataset.go === go) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    details.replaceChildren(template.content.cloneNode(true));

    chosen = go;
    drawWay();

    if (root !== document) return true;
    // The message about a wrong link is no longer true.
    document.querySelector("[data-missing]")?.remove();
    keepAddress();
    return true;
  }

  function drawWay() {
    const place = chosen && inPlan(chosen);
    const start = from ?? (place && String(Number(place.dataset.near) + 1));
    for (const link of root.querySelectorAll(".map-starts a")) {
      if (link.dataset.from === start) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    // For a new tab, where this file does not catch the click.
    const now = chosen ?? new URL(root.querySelector(".map-floors [aria-current]").href).searchParams.toString();
    for (const link of root.querySelectorAll("a[data-from]")) {
      link.setAttribute("href", `${link.getAttribute("href").split("?")[0]}?${now.replace(/&from=\d/, "")}&from=${link.dataset.from}`);
    }

    for (const part of [pin, way, wayLegend]) part.toggleAttribute("hidden", !place);
    if (place) {
      const line = way.querySelector("polyline");
      const route = place.dataset.routes.split("|")[start - 1];
      line.setAttribute("points", route);
      const [x, y] = route.split(/[ ,]/);
      way.querySelector("circle").setAttribute("cx", x);
      way.querySelector("circle").setAttribute("cy", y);
      line.replaceWith(line.cloneNode(true));
      pin.setAttribute("transform", `translate(${place.dataset.pin})`);
      // A new copy starts the short "drop" movement again.
      pin.firstElementChild.replaceWith(pin.firstElementChild.cloneNode(true));
    }
  }

  // The address can be shared, and the other language opens the same store.
  function keepAddress() {
    if (root !== document) return;
    const query = new URLSearchParams(chosen ?? location.search);
    if (from) query.set("from", from);
    history.replaceState(null, "", `${location.pathname}?${query}`);
    languageSwitch.href = `${languageSwitch.pathname}?${query}`;
  }

  // The visitor says where they stand: the same place, another way.
  function startAt(number) {
    from = number;
    for (const link of root.querySelectorAll(".map-floors a")) {
      const url = new URL(link.href);
      url.searchParams.set("from", from);
      link.href = url;
    }
    drawWay();
    keepAddress();
    lookAt(chosen && inPlan(chosen), true);
  }

  // On a phone the details come up from the bottom of the screen, over the map; closed, they are back under it.
  function showCard(open) {
    card.toggleAttribute("data-open", open);
    close.hidden = !open;
  }
  // How far the page has to move: the switches at the top of the screen, and on a low screen further, until the whole way
  // is above the card.
  function aboveCard() {
    // A store that is not in the drawing has only its card.
    if (!inPlan(chosen)) return 0;
    const frame = view.parentElement.getBoundingClientRect().top - 8;
    const drawing = plan.getBoundingClientRect();
    const unit = drawing.height / plan.viewBox.baseVal.height;
    // The way with the store itself, and a little air around them.
    const store = inPlan(chosen).querySelector("rect").getBoundingClientRect();
    const ys = way.querySelector("polyline").getAttribute("points").split(" ").map((point) => drawing.top + point.split(",")[1] * unit);
    const highest = Math.min(store.top, ...ys) - 8;
    const lowest = Math.max(store.bottom, ...ys) + 12;
    const free = innerHeight - card.offsetHeight - 76;
    return Math.max(frame, Math.min(lowest - free, highest));
  }
  close.addEventListener("click", () => showCard(false));

  root.addEventListener("click", (event) => {
    const link = event.target.closest?.("a[data-go], a[data-from]");
    // With these keys the visitor wants a new tab.
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (link.dataset.from) {
      event.preventDefault();
      startAt(link.dataset.from);
      return;
    }
    if (!choose(link.dataset.go)) return;
    event.preventDefault();
    lookAt(inPlan(link.dataset.go), !plan.contains(link));
    // On a phone the map goes to the top of the screen and the card stands at the bottom, so the way and the name of the
    // store are visible together. On a wide screen they stand side by side and the page moves only if it has to.
    if (!wide.matches) showCard(true);
    const behavior = calm ? "auto" : "smooth";
    if (wide.matches) view.scrollIntoView({ block: "nearest", behavior });
    else window.scrollBy({ top: aboveCard(), behavior });
  });

  // Zoom. public/vendor/panzoom is loaded before this file; without it the map simply stays at one size.
  if (window.Panzoom) {
    const panzoom = window.Panzoom(plan, {
      minScale: 1,
      maxScale: 4,
      step: 0.5,
      contain: "outside",
      pinchAndPan: true,
      cursor: "",
      animate: !calm,
      // At normal size one finger scrolls the page up and down, as everywhere else, and moves a wide map sideways.
      touchAction: "pan-y",
      handleStartEvent: () => {},
    });
    const box = root.querySelector(".map-zoom");
    const [out, reset, into] = box.children;

    function update() {
      const scale = panzoom.getScale();
      const zoomed = scale > 1.01;
      out.disabled = reset.disabled = !zoomed;
      into.disabled = scale > 3.99;
      // Zoomed in, one finger moves the map instead of the page.
      panzoom.setOptions({ touchAction: zoomed ? "none" : "pan-y" });
    }
    box.hidden = false;
    robotStepsAside(box, card);
    plan.addEventListener("panzoomchange", update);
    update();

    out.addEventListener("click", () => panzoom.zoomOut());
    into.addEventListener("click", () => panzoom.zoomIn());
    reset.addEventListener("click", () => lookAt(plan.querySelector("a[aria-current]"), true));

    // On a phone the drawing is wider than the screen: show the part with this place, or the entrance.
    // Zoomed in, the visitor has chosen the view, so it changes only when asked ("whole").
    let glide;
    lookAt = (place, whole, animate = !calm) => {
      clearTimeout(glide);
      if (panzoom.getScale() > 1.01) {
        if (!whole) return;
        panzoom.zoom(1, { animate });
      }
      // The middle between the two ends of the way, so that all of it is on the screen.
      const route = way.querySelector("polyline").getAttribute("points");
      const start = begins(from ?? 1);
      const xs = place ? route.split(" ").map((point) => Number.parseFloat(point)) : [start];
      const unit = plan.clientWidth / plan.viewBox.baseVal.width;
      const show = (x, options) => panzoom.pan(view.clientWidth / 2 - x * unit, 0, options);
      const long = (Math.max(...xs) - Math.min(...xs)) * unit > view.clientWidth - 40;
      if (!long) return show((Math.min(...xs) + Math.max(...xs)) / 2, { animate });
      // From the far entrance the way is wider than a phone: the map shows where it begins, then goes along it to the place.
      if (!animate) return show(xs.at(-1), { animate });
      show(xs[0], { animate });
      glide = setTimeout(() => show(xs.at(-1), { animate, duration: 1400 }), 700);
    };
    // "clip" instead of "hidden": otherwise the browser itself could scroll the box to a link with the focus.
    view.scrollLeft = 0;
    view.style.overflow = "clip";
    const show = () => lookAt(plan.querySelector("a[aria-current]"), true, false);
    // The library goes to its own start position in a timer of its own; this one comes after it.
    setTimeout(show);
    let shown = view.clientWidth;
    // Turning the phone changes the width; a height change (the address bar) must not move the map.
    addEventListener("resize", () => {
      if (view.isConnected && view.clientWidth !== shown) show();
      shown = view.clientWidth;
    });
    plan.addEventListener("focusin", (event) => {
      if (event.target === plan || !event.target.matches(":focus-visible")) return;
      clearTimeout(glide);
      // The keyboard reached a place outside the box: move it to the middle, at the zoom the visitor has now.
      const frame = view.getBoundingClientRect();
      const place = event.target.getBoundingClientRect();
      if (place.left >= frame.left && place.right <= frame.right && place.top >= frame.top && place.bottom <= frame.bottom) return;
      const scale = panzoom.getScale();
      const x = (frame.left + frame.right - place.left - place.right) / 2 / scale;
      const y = (frame.top + frame.bottom - place.top - place.bottom) / 2 / scale;
      panzoom.pan(x, y, { relative: true });
    });

    // Two fingers always belong to the map: otherwise the browser would start to scroll the page and stop the zoom.
    const twoFingers = (event) => {
      if (event.touches.length > 1) event.preventDefault();
    };
    view.addEventListener("touchstart", twoFingers, { passive: false });
    view.addEventListener("touchmove", twoFingers, { passive: false });

    // The wheel scrolls the page. With Ctrl (a trackpad pinch counts as that) it zooms.
    view.addEventListener(
      "wheel",
      (event) => {
        if (event.ctrlKey || event.metaKey) panzoom.zoomWithWheel(event);
      },
      { passive: false },
    );

    // The end of a drag is not a tap on the store under the finger.
    let start;
    let dragged = false;
    view.addEventListener("pointerdown", (event) => {
      // The finger is stronger than our own movement.
      clearTimeout(glide);
      dragged = !event.isPrimary;
      if (event.isPrimary) start = event;
    });
    view.addEventListener("pointermove", (event) => {
      if (start && event.isPrimary && Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 8) dragged = true;
    });
    view.addEventListener(
      "click",
      (event) => {
        // detail 0: the keyboard, which cannot drag.
        if (dragged && event.detail > 0) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
      true,
    );
    // A computer would otherwise start to carry the link itself.
    view.addEventListener("dragstart", (event) => event.preventDefault());
  }
}

if (document.querySelector(".map-view")) setUpMap(document);
