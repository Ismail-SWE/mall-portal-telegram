// Quicker map: choosing a store without loading the page again, and zoom. Without this file every place is still a link.
const view = document.querySelector(".map-view");
const plan = view.querySelector(".plan");
const pin = plan.querySelector(".map-pin");
const details = document.getElementById("map-store");
const languageSwitch = document.getElementById("switch");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Choosing a store
function choose(slug) {
  const template = [...document.querySelectorAll("template[data-details]")].find((item) => item.dataset.details === slug);
  if (!template) return false;

  for (const link of document.querySelectorAll("a[data-store]")) {
    if (link.dataset.store === slug) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
  details.replaceChildren(template.content.cloneNode(true));

  const place = plan.querySelector(`a[data-store="${slug}"]`);
  pin.toggleAttribute("hidden", !place);
  if (place) {
    pin.setAttribute("transform", `translate(${place.dataset.pin})`);
    // A new copy starts the short "drop" movement again.
    pin.firstElementChild.replaceWith(pin.firstElementChild.cloneNode(true));
  }

  // The message about a wrong link is no longer true.
  document.querySelector("[data-missing]")?.remove();
  // The address can be shared, and the other language opens the same store.
  history.replaceState(null, "", `${location.pathname}?store=${slug}`);
  languageSwitch.href = `${languageSwitch.pathname}?store=${slug}`;
  return true;
}

document.addEventListener("click", (event) => {
  const link = event.target.closest?.("a[data-store]");
  // With these keys the visitor wants a new tab.
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return;
  if (!choose(link.dataset.store)) return;
  event.preventDefault();
  // From the list under the map: back up to the map. From the map: only as far as needed to see the details.
  const target = plan.contains(link) ? details : view;
  target.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
});

// Zoom. public/vendor/panzoom is loaded before this file; without it the map simply stays at one size.
if (window.Panzoom) {
  const panzoom = window.Panzoom(plan, {
    minScale: 1,
    maxScale: 4,
    step: 0.5,
    contain: "outside",
    panOnlyWhenZoomed: true,
    pinchAndPan: true,
    cursor: "",
    animate: !calm,
    // At normal size one finger scrolls the page, as everywhere else.
    touchAction: "pan-y",
    handleStartEvent: () => {},
  });
  const box = document.querySelector(".map-zoom");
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
  plan.addEventListener("panzoomchange", update);
  update();

  out.addEventListener("click", () => panzoom.zoomOut());
  into.addEventListener("click", () => panzoom.zoomIn());
  reset.addEventListener("click", () => panzoom.reset());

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
