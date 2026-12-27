// Quicker map: choosing a store or a room without loading the page again, and zoom. Without this file every place is still a link.
// "root" is what holds the map: the whole map page, or a box on the home page (home-map.js), where the address stays as it is.
import "./live.js";
import { say, showScanButtons } from "./scan-button.js";

// On a phone the robot (helper.hbs) stands where the stores, the zoom buttons and the card pass by: it steps aside while one of
// them is in the lower part of the screen. One watcher for the page: on the home page another floor brings new buttons and a new card.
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

// "load" opens another address of the map: a new page, or on the home page the same box again.
export function setUpMap(root, load = (url) => location.assign(url)) {
  const view = root.querySelector(".map-view");
  // The floor is there twice, wide and high for a phone (floorPlan.ts); the screen shows one of them.
  const plans = [...view.querySelectorAll(".plan")];
  if (plans.length === 0) return;
  const broad = matchMedia("(min-width: 40rem)");
  let plan = plans[broad.matches ? 0 : 1] ?? plans[0];
  const wayLegend = root.querySelector(".legend-route");
  const details = root.querySelector("#map-store");
  const card = root.querySelector(".map-card");
  const close = card.querySelector(".map-close");
  const wide = matchMedia("(min-width: 60rem)");
  const languageSwitch = document.getElementById("switch");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Shows the whole floor again; the zoom below fills it in.
  let showAll = () => {};

  // Choosing a store or a room. "go" is the end of its address: "store=dior", "floor=1&room=bank".
  let chosen = root.querySelector("a[data-go][aria-current]")?.dataset.go;
  // "1" or "2" after the visitor has said where they are; until then every way begins at the nearer entrance or escalator.
  const map = root.querySelector(".map");
  let from = map.dataset.from;
  // The place beside which the visitor stands ("z-1-03"), after they have shown it with the button "I am here". It wins over "from".
  let here = map.dataset.at;
  // The place to go to, while another floor is shown: the visitor looks for themselves there, or walks to the escalators.
  let elsewhere = map.dataset.elsewhere;
  // The store that the map shows by itself at the opening. It is no goal of the visitor.
  let example = map.hasAttribute("data-example");
  let picking = map.hasAttribute("data-picking");
  let latest = 0;
  const hereButton = root.querySelector(".map-here");
  const path = hereButton.getAttribute("href").split("?")[0];
  const [pickNote, changeNote] = ["pick", "change"].map((name) => root.querySelector(`[data-note="${name}"]`));
  const cancel = pickNote.querySelector("a");
  const thisFloor = root.querySelector(".map-floors [aria-current]").dataset.floor;
  const inPlan = (go, drawing = plan) => [...drawing.querySelectorAll("a[data-go]")].find((link) => link.dataset.go === go);

  function choose(go) {
    const template = [...root.querySelectorAll("template[data-details]")].find((item) => item.dataset.details === go);
    if (!template) return false;

    for (const link of root.querySelectorAll("a[data-go]")) {
      if (link.dataset.go === go) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    details.replaceChildren(template.content.cloneNode(true));

    chosen = go;
    example = false;
    elsewhere = undefined;
    drawWay();
    // For stats.js.
    document.dispatchEvent(new CustomEvent("map:chosen", { detail: go }));

    if (root !== document) return true;
    // The message about a wrong link is no longer true.
    document.querySelector("[data-missing]")?.remove();
    keepAddress();
    return true;
  }

  function drawWay() {
    const place = chosen && inPlan(chosen);
    // Which of the ways of the place: from the visitor, from the entrance they chose or from the nearer one.
    const start = here ? "3" : (from ?? (place && String(Number(place.dataset.near) + 1)));
    for (const link of root.querySelectorAll(".map-starts a[data-from]")) {
      if (link.dataset.from === start) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    if (here || picking) hereButton.setAttribute("aria-current", "true");
    else hereButton.removeAttribute("aria-current");
    if (!here) hereButton.querySelector("span").textContent = hereButton.dataset.label;
    writeLinks();

    // The place is on another floor than the visitor: first to the escalators.
    const hall = here && place?.dataset.hall;
    changeNote.hidden = picking || !hall;
    if (hall) changeNote.querySelector("span").textContent = changeNote.dataset.text.replace("{hall}", changeNote.dataset.halls.split("|")[hall - 1]);

    const spot = here && [...plan.querySelectorAll("a[data-at]")].find((link) => link.dataset.at === here);
    // Not among the places of this floor: the dot stays as the server drew it (a QR code, a free place, or another floor).
    if (spot || !here) showDot(spot);
    wayLegend.textContent = !plan.querySelector(".here").hasAttribute("hidden") ? wayLegend.dataset.here : wayLegend.dataset.start;

    wayLegend.toggleAttribute("hidden", !place);
    // In both drawings, so that turning the phone keeps the way.
    for (const drawing of plans) {
      const pin = drawing.querySelector(".map-pin");
      const way = drawing.querySelector(".route");
      for (const part of [pin, way]) part.toggleAttribute("hidden", !place);
      if (!place) continue;
      const { routes, pin: tip } = inPlan(chosen, drawing).dataset;
      const line = way.querySelector("polyline");
      const route = routes.split("|")[start - 1];
      line.setAttribute("points", route);
      const [x, y] = route.split(/[ ,]/);
      way.querySelector("circle").setAttribute("cx", x);
      way.querySelector("circle").setAttribute("cy", y);
      line.replaceWith(line.cloneNode(true));
      pin.setAttribute("transform", `translate(${tip})`);
      // A new copy starts the short "drop" movement again.
      pin.firstElementChild.replaceWith(pin.firstElementChild.cloneNode(true));
    }
  }

  // The blue dot in front of the place where the visitor stands.
  function showDot(spot) {
    for (const drawing of plans) {
      const dot = drawing.querySelector(".here");
      dot.toggleAttribute("hidden", !spot);
      if (spot) dot.setAttribute("transform", `translate(${inPlan(spot.dataset.go, drawing).dataset.pin})`);
    }
  }

  // Links that this file does not catch: another floor, and everything in a new tab.
  function writeLinks() {
    const start = here ? `&at=${here}` : from ? `&from=${from}` : "";
    const goal = elsewhere ?? (example ? undefined : chosen);
    const now = elsewhere ?? chosen ?? `floor=${thisFloor}`;
    for (const link of root.querySelectorAll(".map-floors a")) {
      const { floor } = link.dataset;
      link.setAttribute("href", `${path}?${picking ? `${goal ? `${goal}&` : ""}pick=${floor}` : `floor=${floor}`}${start}`);
    }
    for (const link of root.querySelectorAll("a[data-from]")) link.setAttribute("href", `${path}?${now}&from=${link.dataset.from}`);
    hereButton.setAttribute("href", `${path}?${goal ? `${goal}&` : ""}pick=${thisFloor}${start}`);
    cancel.setAttribute("href", `${path}?${now}${start}`);
    const journey = root.querySelector("[data-journey]");
    journey?.setAttribute("href", `${journey.getAttribute("href").split("?")[0]}${here ? `?at=${here}` : ""}`);
    if (!elsewhere) changeNote.querySelector("a").setAttribute("href", `${path}?${now}${start}&first=1`);
  }

  // "I am here" was pressed: the next tap on a place says where the visitor stands, not where they want to go.
  function pick(on) {
    picking = on;
    map.toggleAttribute("data-picking", on);
    if (on) showCard(false);
    // The pressed link or button goes away with its line.
    else if (pickNote.contains(document.activeElement)) hereButton.focus({ preventScroll: true });
    pickNote.hidden = !on;
    drawWay();
  }

  function forgetExample() {
    example = false;
    chosen = undefined;
    for (const link of root.querySelectorAll("a[data-go][aria-current]")) link.removeAttribute("aria-current");
    details.replaceChildren(root.querySelector('template[data-details=""]').content.cloneNode(true));
  }

  // The visitor stands beside this place, or at a QR code ("1-03"). The server works out the ways from there; only they are taken from its page, so the
  // zoom and the card stay as they are.
  async function standAt(at) {
    const spot = [...plan.querySelectorAll("a[data-at]")].find((link) => link.dataset.at === at);
    if (example) forgetExample();
    // A code of the other floor: the way begins there.
    const there = at.match(/\d/)[0] !== thisFloor;
    if (elsewhere || (there && chosen)) return load(`${path}?${elsewhere ?? chosen}&at=${at}&first=1`);
    if (there) return load(`${path}?at=${at}`);
    const url = `${path}?${chosen ?? `floor=${thisFloor}`}&at=${at}`;
    const mine = ++latest;
    pick(false);
    // At once, while the ways are on their way.
    if (spot) showDot(spot);
    map.setAttribute("aria-busy", "true");
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Map: ${response.status}`);
      const page = new DOMParser().parseFromString(await response.text(), "text/html");
      // Meanwhile the visitor has shown another place or an entrance.
      if (mine !== latest || !map.isConnected) return;
      for (const [index, drawing] of [...page.querySelectorAll(".plan")].entries()) {
        // A code is not one of the places, so its dot comes from the server too.
        plans[index].querySelector(".here").setAttribute("transform", drawing.querySelector(".here").getAttribute("transform"));
        plans[index].querySelector(".here").removeAttribute("hidden");
        for (const place of drawing.querySelectorAll("a[data-go]")) {
          const same = inPlan(place.dataset.go, plans[index]);
          if (same) same.dataset.routes = place.dataset.routes;
        }
      }
      here = at;
      from = undefined;
      hereButton.querySelector("span").textContent = page.querySelector(".map-here span").textContent;
      for (const link of root.querySelectorAll("a[data-hall]")) delete link.dataset.hall;
      drawWay();
      keepAddress();
      showAll();
    } catch {
      // On the home page another floor may have taken the place of this box.
      if (mine === latest && map.isConnected) load(url);
    } finally {
      if (mine === latest) map.removeAttribute("aria-busy");
    }
  }

  // The address can be shared, and the other language opens the same store.
  function keepAddress() {
    if (root !== document) return;
    const query = new URLSearchParams(chosen ?? `floor=${thisFloor}`);
    for (const name of ["from", "at", "pick", "first"]) query.delete(name);
    if (here) query.set("at", here);
    else if (from) query.set("from", from);
    history.replaceState(history.state, "", `${location.pathname}?${query}`);
    languageSwitch.href = `${languageSwitch.pathname}?${query}`;
  }

  // The visitor stands at an entrance (upstairs: at the escalators): the same place, another way.
  function startAt(number) {
    if (elsewhere) return load(`${path}?${elsewhere}&from=${number}`);
    latest++;
    map.removeAttribute("aria-busy");
    from = number;
    here = undefined;
    pick(false);
    keepAddress();
    showAll();
  }

  // The camera reads the code on the wall instead of a tap on the map.
  showScanButtons(root);
  const camera = root.querySelector("#camera");
  root.querySelector("[data-scan]")?.addEventListener("click", () => {
    import("./scan.js").then(({ scan }) => scan(camera, standAt, say)).catch(() => say(camera.dataset.noCamera));
  });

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
    const ys = plan.querySelector(".route polyline").getAttribute("points").split(" ").map((point) => drawing.top + point.split(",")[1] * unit);
    const highest = Math.min(store.top, ...ys) - 8;
    const lowest = Math.max(store.bottom, ...ys) + 12;
    const free = innerHeight - card.offsetHeight - 76;
    return Math.max(frame, Math.min(lowest - free, highest));
  }
  close.addEventListener("click", () => showCard(false));

  root.addEventListener("click", (event) => {
    const link = event.target.closest?.("a[data-go], a[data-from], .map-here, [data-note=pick] a");
    // With these keys the visitor wants a new tab.
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (link.dataset.from) {
      event.preventDefault();
      startAt(link.dataset.from);
      return;
    }
    if (link === hereButton || link === cancel) {
      // Back to the floor of the place to go to: the link leads there.
      event.preventDefault();
      if (picking && elsewhere) load(cancel.getAttribute("href"));
      else pick(link === hereButton && !picking);
      return;
    }
    if (picking) {
      const spot = inPlan(link.dataset.go);
      if (!spot) return;
      event.preventDefault();
      standAt(spot.dataset.at);
      return;
    }
    if (!choose(link.dataset.go)) return;
    event.preventDefault();
    // Zoomed in, a tap on the drawing keeps the view that the visitor has made.
    if (!plan.contains(link)) showAll();
    // On a phone the map goes to the top of the screen and the card stands at the bottom, so the way and the name of the
    // store are visible together. On a wide screen they stand side by side and the page moves only if it has to.
    if (!wide.matches) showCard(true);
    const behavior = calm ? "auto" : "smooth";
    if (wide.matches) view.scrollIntoView({ block: "nearest", behavior });
    else window.scrollBy({ top: aboveCard(), behavior });
  });

  // Zoom. public/vendor/panzoom is loaded before this file; without it the map simply stays at one size.
  if (window.Panzoom) {
    const zooms = plans.map((drawing) => window.Panzoom(drawing, {
      minScale: 1,
      maxScale: 4,
      step: 0.5,
      contain: "outside",
      pinchAndPan: true,
      cursor: "",
      animate: !calm,
      // At normal size one finger scrolls the page, as everywhere else.
      touchAction: "pan-y",
      handleStartEvent: () => {},
    }));
    let panzoom = zooms[plans.indexOf(plan)];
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
    robotStepsAside(view, box, card);
    for (const drawing of plans) drawing.addEventListener("panzoomchange", update);
    update();

    out.addEventListener("click", () => panzoom.zoomOut());
    into.addEventListener("click", () => panzoom.zoomIn());
    reset.addEventListener("click", () => showAll());

    showAll = (animate = !calm) => {
      panzoom.zoom(1, { animate });
      panzoom.pan(0, 0, { animate });
    };
    // "clip" instead of "hidden": otherwise the browser itself could scroll the box to a link with the focus.
    view.scrollLeft = 0;
    view.style.overflow = "clip";
    // The phone was turned: the other drawing, from its beginning.
    broad.addEventListener?.("change", () => {
      plan = plans[broad.matches ? 0 : 1] ?? plans[0];
      panzoom = zooms[plans.indexOf(plan)];
      showAll(false);
      update();
    });
    view.addEventListener("focusin", (event) => {
      if (event.target === plan || !event.target.matches(":focus-visible")) return;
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
