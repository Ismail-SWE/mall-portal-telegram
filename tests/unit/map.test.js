// @vitest-environment happy-dom
import { expect, it, vi } from "vitest";

// Choosing a place in the browser: the same result as the page the server draws, without loading it.
it("shows the way, the pin and the details of the store or the room that was tapped", async () => {
  // A phone that allows movement.
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  window.scrollBy = () => {};
  const place = (go, pin, routes) => `<a data-go="${go}" data-pin="${pin}" data-near="0" data-routes="${routes}" href="/uz/map?${go}"><rect/></a>`;
  document.body.innerHTML = `<a id="switch" href="/ru/map">Русский</a><div class="map">
    <nav class="map-floors"><a href="/uz/map?floor=1" aria-current="true">1</a><a href="/uz/map?floor=2">2</a></nav>
    <nav class="map-starts"><a href="/uz/map?floor=1&amp;from=1" data-from="1">1</a><a href="/uz/map?floor=1&amp;from=2" data-from="2">2</a></nav>
    <div class="map-view"><svg class="plan">
    ${place("store=dior", "310 380", "800,1100 310,380|1500,1100 310,380")}${place("floor=1&amp;room=bank", "1137 500", "800,1100 1137,500|1500,1100 1137,500")}
    <g class="route" hidden><polyline points=""/><polyline points=""/><circle cx="0" cy="0"/></g><g class="map-pin" hidden><g></g></g></svg></div>
    <span class="legend-route" hidden></span><div class="map-card"><button class="map-close" hidden></button><div id="map-store"></div></div></div>
    <template data-details="store=dior"><h2>Dior</h2></template><template data-details="floor=1&amp;room=bank"><h2>Bank</h2></template>`;
  await import("../../public/js/map.js");

  const lines = () => [...document.querySelectorAll(".route polyline")].map((line) => line.getAttribute("points"));
  for (const [go, name, end] of [["store=dior", "Dior", "310 380"], ["floor=1&room=bank", "Bank", "1137 500"]]) {
    const link = document.querySelector(`[data-go="${go}"]`);
    const tap = new MouseEvent("click", { bubbles: true, cancelable: true });
    link.dispatchEvent(tap);

    expect(tap.defaultPrevented).toBe(true);
    expect(document.querySelectorAll("[data-go][aria-current]")).toHaveLength(1);
    expect(document.querySelector(".map-starts [aria-current]").dataset.from).toBe("1");
    // On a phone the details come up as a card, and it can be closed.
    expect(document.querySelector(".map-card").hasAttribute("data-open")).toBe(true);
    document.querySelector(".map-close").click();
    expect(document.querySelector(".map-card").hasAttribute("data-open")).toBe(false);
    expect(link.getAttribute("aria-current")).toBe("true");
    expect(document.querySelector(".route circle").getAttribute("cx")).toBe("800");
    expect(lines()).toEqual(Array(2).fill(link.dataset.routes.split("|")[0]));
    expect(document.querySelector(".map-pin").getAttribute("transform")).toBe(`translate(${end})`);
    for (const part of [".route", ".map-pin", ".legend-route"]) expect(document.querySelector(part).hasAttribute("hidden")).toBe(false);
    expect(document.getElementById("map-store").textContent).toBe(name);
    expect(location.search).toBe(`?${go}`);
  }

  // From the other entrance: the same place, another way, and the next places keep that entrance.
  document.querySelector('.map-starts [data-from="2"]').click();
  expect(document.getElementById("map-store").textContent).toBe("Bank");
  expect(lines()).toEqual(Array(2).fill("1500,1100 1137,500"));
  expect(location.search).toBe("?floor=1&room=bank&from=2");
  expect(document.querySelector(".map-floors a:last-child").getAttribute("href")).toContain("floor=2&from=2");
  document.querySelector('[data-go="store=dior"]').dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  expect(lines()[0]).toBe("1500,1100 310,380");
  expect(document.getElementById("switch").getAttribute("href")).toMatch(/\?store=dior&from=2$/);
});
