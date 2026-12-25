// Quicker map: choosing a store or a room without loading the page again, and zoom. Without this file every place is still a link.
// "root" is what holds the map: the whole map page, or a box on the home page (home-map.js), where the address stays as it is.
import "./live.js";

export function setUpMap(root) {
  const view = root.querySelector(".map-view");
  const plan = view.querySelector(".plan");
  const pin = plan.querySelector(".map-pin");
  const way = plan.querySelector(".route");
  const wayLegend = root.querySelector(".legend-route");
  const details = root.querySelector("#map-store");
  const languageSwitch = document.getElementById("switch");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Moves the drawing sideways to a place; the zoom below fills it in.
  let lookAt = () => {};

  // Choosing a store or a room. "go" is the end of its address: "store=dior", "floor=1&room=bank".
  const inPlan = (go) => [...plan.querySelectorAll("a[data-go]")].find((link) => link.dataset.go === go);

  function choose(go) {
    const template = [...root.querySelectorAll("template[data-details]")].find((item) => item.dataset.details === go);
    if (!template) return false;

    for (const link of root.querySelectorAll("a[data-go]")) {
      if (link.dataset.go === go) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    details.replaceChildren(template.content.cloneNode(true));

    const place = inPlan(go);
    for (const part of [pin, way, wayLegend]) part.toggleAttribute("hidden", !place);
    if (place) {
      const lines = way.querySelectorAll("polyline");
      for (const line of lines) line.setAttribute("points", place.dataset.route);
      // The way begins at the nearer entrance or escalator.
      const [x, y] = place.dataset.route.split(/[ ,]/);
      way.querySelector("circle").setAttribute("cx", x);
      way.querySelector("circle").setAttribute("cy", y);
      lines[1].replaceWith(lines[1].cloneNode(true));
      pin.setAttribute("transform", `translate(${place.dataset.pin})`);
      // A new copy starts the short "drop" movement again.
      pin.firstElementChild.replaceWith(pin.firstElementChild.cloneNode(true));
    }

    if (root !== document) return true;
    // The message about a wrong link is no longer true.
    document.querySelector("[data-missing]")?.remove();
    // The address can be shared, and the other language opens the same store.
    history.replaceState(null, "", `${location.pathname}?${go}`);
    languageSwitch.href = `${languageSwitch.pathname}?${go}`;
    return true;
  }

  root.addEventListener("click", (event) => {
    const link = event.target.closest?.("a[data-go]");
    // With these keys the visitor wants a new tab.
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (!choose(link.dataset.go)) return;
    event.preventDefault();
    lookAt(inPlan(link.dataset.go), !plan.contains(link));
    // On a phone the details are under the map: the map goes to the top of the screen, so the whole way and the name of
    // the store are visible together. On a wide screen they stand side by side and the page moves only if it has to.
    const under = details.offsetTop > view.offsetTop + view.offsetHeight;
    view.scrollIntoView({ block: under ? "start" : "nearest", behavior: calm ? "auto" : "smooth" });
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
    // On a phone the robot (helper.hbs) stands where these buttons pass by: it steps aside while they are in the lower part.
    new IntersectionObserver(([entry]) => document.body.toggleAttribute("data-map-buttons", entry.isIntersecting), {
      rootMargin: "-65% 0px 0px",
    }).observe(box);
    plan.addEventListener("panzoomchange", update);
    update();

    out.addEventListener("click", () => panzoom.zoomOut());
    into.addEventListener("click", () => panzoom.zoomIn());
    reset.addEventListener("click", () => lookAt(plan.querySelector("a[aria-current]"), true));

    // On a phone the drawing is wider than the screen: show the part with this place, or the entrance.
    // Zoomed in, the visitor has chosen the view, so it changes only when asked ("whole").
    lookAt = (place, whole, animate = !calm) => {
      if (panzoom.getScale() > 1.01) {
        if (!whole) return;
        panzoom.zoom(1, { animate });
      }
      // The middle between the two ends of the way, so that all of it is on the screen.
      const xs = place ? place.dataset.route.split(" ").map((point) => Number.parseFloat(point)) : [way.querySelector("circle").cx.baseVal.value];
      const middle = (Math.min(...xs) + Math.max(...xs)) / 2;
      const width = plan.clientWidth;
      panzoom.pan(view.clientWidth / 2 - (middle / plan.viewBox.baseVal.width) * width, 0, { animate });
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
      if (event.target.matches(":focus-visible")) lookAt(event.target.closest("a"), true);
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
