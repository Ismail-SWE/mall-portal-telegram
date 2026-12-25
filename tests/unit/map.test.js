// @vitest-environment happy-dom
import { expect, it, vi } from "vitest";

// Choosing a store in the browser: the same result as the page the server draws, without loading it.
it("shows the way, the pin and the details of the store that was tapped", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  const place = (slug, pin, route) =>
    `<a class="place" data-store="${slug}" data-pin="${pin}" data-route="${route}" href="/uz/map?store=${slug}"><rect/></a>`;
  document.body.innerHTML = `<a id="switch" href="/ru/map">Русский</a><div class="map-view"><svg class="plan">
    ${place("dior", "310 380", "800,1100 310,380")}${place("lego", "1137 500", "800,1100 1137,500")}
    <g class="route" hidden><polyline points=""/><circle cx="0" cy="0"/></g><g class="map-pin" hidden><g></g></g></svg></div>
    <span class="legend-route" hidden></span><div id="map-store"></div>
    <template data-details="dior"><h2>Dior</h2></template><template data-details="lego"><h2>LEGO</h2></template>`;
  await import("../../public/js/map.js");

  for (const [slug, name, end] of [["dior", "Dior", "310 380"], ["lego", "LEGO", "1137 500"]]) {
    const link = document.querySelector(`[data-store="${slug}"]`);
    const tap = new MouseEvent("click", { bubbles: true, cancelable: true });
    link.dispatchEvent(tap);

    expect(tap.defaultPrevented).toBe(true);
    expect(document.querySelectorAll("[aria-current]")).toHaveLength(1);
    expect(link.getAttribute("aria-current")).toBe("true");
    expect(document.querySelector(".route circle").getAttribute("cx")).toBe("800");
    expect(document.querySelector(".route polyline").getAttribute("points")).toBe(link.dataset.route);
    expect(document.querySelector(".map-pin").getAttribute("transform")).toBe(`translate(${end})`);
    for (const part of [".route", ".map-pin", ".legend-route"]) expect(document.querySelector(part).hasAttribute("hidden")).toBe(false);
    expect(document.getElementById("map-store").textContent).toBe(name);
    expect(location.search).toBe(`?store=${slug}`);
  }
});
