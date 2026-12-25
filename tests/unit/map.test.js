// @vitest-environment happy-dom
import { expect, it, vi } from "vitest";

// Choosing a place in the browser: the same result as the page the server draws, without loading it.
it("shows the way, the pin and the details of the store or the room that was tapped", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  const place = (go, pin, route) => `<a data-go="${go}" data-pin="${pin}" data-route="${route}" href="/uz/map?${go}"><rect/></a>`;
  document.body.innerHTML = `<a id="switch" href="/ru/map">Русский</a><div class="map-view"><svg class="plan">
    ${place("store=dior", "310 380", "800,1100 310,380")}${place("floor=1&amp;room=bank", "1137 500", "800,1100 1137,500")}
    <g class="route" hidden><polyline points=""/><circle cx="0" cy="0"/></g><g class="map-pin" hidden><g></g></g></svg></div>
    <span class="legend-route" hidden></span><div id="map-store"></div>
    <template data-details="store=dior"><h2>Dior</h2></template><template data-details="floor=1&amp;room=bank"><h2>Bank</h2></template>`;
  await import("../../public/js/map.js");

  for (const [go, name, end] of [["store=dior", "Dior", "310 380"], ["floor=1&room=bank", "Bank", "1137 500"]]) {
    const link = document.querySelector(`[data-go="${go}"]`);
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
    expect(location.search).toBe(`?${go}`);
  }
});
