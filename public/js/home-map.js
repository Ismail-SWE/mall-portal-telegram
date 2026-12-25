// The floor map on the home page. The home page may be kept for a day, the map only for a minute, so the map is not part of
// it: this file takes it from the map page when the visitor comes near. Without this file there is a link to the map.
import { setUpMap } from "./map.js";

const section = document.querySelector("[data-map]");
let latest = 0;

const loadScript = (src) =>
  new Promise((done) => {
    const script = document.createElement("script");
    script.src = src;
    // Without the zoom library the map still works, at one size.
    script.onload = script.onerror = done;
    document.head.append(script);
  });

async function open(url) {
  const mine = ++latest;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Map: ${response.status}`);
  const page = new DOMParser().parseFromString(await response.text(), "text/html");
  if (!window.Panzoom) await loadScript(page.querySelector('script[src*="panzoom"]').getAttribute("src"));
  // The visitor has already asked for another floor.
  if (mine !== latest) return;

  const box = document.createElement("div");
  box.className = "map-box";
  box.append(page.querySelector(".map"), ...page.querySelectorAll("template[data-details]"));
  section.querySelector(".map-box").replaceWith(box);

  const floors = section.querySelector(".map-floors");
  const focused = floors?.contains(document.activeElement);
  floors?.remove();
  section.querySelector(".map-head").append(page.querySelector(".map-floors"));
  if (focused) section.querySelector(".map-floors [aria-current]").focus({ preventScroll: true });
  setUpMap(box);
}

section.addEventListener("click", (event) => {
  const link = event.target.closest(".map-floors a");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  open(link.href).catch(() => location.assign(link.href));
});

const near = new IntersectionObserver(
  ([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    // Not loaded: the link to the map page stays in its place.
    open(section.dataset.map).catch(() => {});
  },
  { rootMargin: "500px" },
);
near.observe(section);
