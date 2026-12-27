// @vitest-environment happy-dom
import { expect, it, vi } from "vitest";
import { scan } from "../../public/js/scan.js";

// The camera: scan.test.js looks after it. Here it finds what the test says.
vi.mock("../../public/js/scan.js", () => ({ scan: vi.fn() }));

// Choosing a place in the browser: the same result as the page the server draws, without loading it.
it("shows the way, the pin and the details of the store or the room that was tapped", async () => {
  // A phone that allows movement.
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  window.scrollBy = () => {};
  const place = (go, at, pin, routes) => `<a data-go="${go}" data-pin="${pin}" data-at="${at}" data-near="0" data-routes="${routes}" href="/uz/map?${go}"><rect/></a>`;
  document.body.innerHTML = `<a id="switch" href="/ru/map">Русский</a><a data-journey href="/uz/journey">Journey</a><div class="map">
    <nav class="map-floors"><a data-floor="1" href="/uz/map?floor=1" aria-current="true">1</a><a data-floor="2" href="/uz/map?floor=2">2</a></nav>
    <nav class="map-starts"><a href="/uz/map?floor=1&amp;from=1" data-from="1">1</a><a href="/uz/map?floor=1&amp;from=2" data-from="2">2</a><a class="map-here" href="/uz/map?floor=1&amp;pick=1" data-label="I am here"><span>I am here</span></a></nav>
    <p data-note="pick" hidden><span></span><button data-scan hidden></button><a href="/uz/map?floor=1">Cancel</a></p><p data-note="change" data-text="First to {hall}" data-halls="A|B" hidden><span></span><a href="/uz/map?floor=1&amp;first=1">Show</a></p>
    <div class="map-view"><svg class="plan">
    ${place("store=dior", "z-1-05", "310 380", "800,1100 310,380|1500,1100 310,380")}${place("floor=1&amp;room=bank", "r-1-bank", "1137 500", "800,1100 1137,500|1500,1100 1137,500")}
    <g class="route" hidden><polyline points=""/><circle cx="0" cy="0"/></g><g class="here" hidden></g><g class="map-pin" hidden><g></g></g></svg></div>
    <span class="legend-route" data-start="From the entrance" data-here="From you" hidden></span><div class="map-card"><button class="map-close" hidden></button><div id="map-store"></div></div></div>
    <template data-details="">None</template><template data-details="store=dior"><h2>Dior</h2></template><template data-details="floor=1&amp;room=bank"><h2>Bank</h2></template>`;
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
    expect(lines()).toEqual([link.dataset.routes.split("|")[0]]);
    expect(document.querySelector(".map-pin").getAttribute("transform")).toBe(`translate(${end})`);
    for (const part of [".route", ".map-pin", ".legend-route"]) expect(document.querySelector(part).hasAttribute("hidden")).toBe(false);
    expect(document.getElementById("map-store").textContent).toBe(name);
    expect(location.search).toBe(`?${go}`);
  }

  // From the other entrance: the same place, another way, and the next places keep that entrance.
  document.querySelector('.map-starts [data-from="2"]').click();
  expect(document.getElementById("map-store").textContent).toBe("Bank");
  expect(lines()).toEqual(["1500,1100 1137,500"]);
  expect(location.search).toBe("?floor=1&room=bank&from=2");
  expect(document.querySelector(".map-floors a:last-child").getAttribute("href")).toContain("floor=2&from=2");
  document.querySelector('[data-go="store=dior"]').dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  expect(lines()[0]).toBe("1500,1100 310,380");
  expect(document.getElementById("switch").getAttribute("href")).toMatch(/\?store=dior&from=2$/);

  // "I am here": the next tap shows where the visitor stands, and the goal stays Dior.
  const button = document.querySelector(".map-here");
  const map = document.querySelector(".map");
  const click = (link) => link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  click(button);
  expect(map.hasAttribute("data-picking")).toBe(true);
  expect(document.querySelector('[data-note="pick"]').hidden).toBe(false);
  expect(document.querySelector(".map-floors a:last-child").getAttribute("href")).toBe("/uz/map?store=dior&pick=2&from=2");
  click(document.querySelector('[data-note="pick"] a'));
  expect(map.hasAttribute("data-picking")).toBe(false);

  // The server's page brings the ways from there.
  const answer = document.documentElement.outerHTML
    .replace('data-routes="800,1100 310,380|1500,1100 310,380"', 'data-routes="800,1100 310,380|1500,1100 310,380|1137,500 310,380"')
    .replace("<span>I am here</span>", "<span>Beside the bank</span>");
  const fetched = vi.fn(async () => ({ ok: true, text: async () => answer }));
  vi.stubGlobal("fetch", fetched);
  click(button);
  click(document.querySelector('[data-go="floor=1&room=bank"]'));
  await vi.waitFor(() => expect(button.textContent).toBe("Beside the bank"));
  expect(fetched).toHaveBeenCalledWith("/uz/map?store=dior&at=r-1-bank");
  expect(document.getElementById("map-store").textContent).toBe("Dior");
  expect(lines()).toEqual(["1137,500 310,380"]);
  expect(document.querySelector(".here").getAttribute("transform")).toBe("translate(1137 500)");
  expect(document.querySelector(".here").hasAttribute("hidden")).toBe(false);
  expect(document.querySelector(".legend-route").textContent).toBe("From you");
  expect(document.querySelectorAll(".map-starts [aria-current]")).toHaveLength(1);
  expect(location.search).toBe("?store=dior&at=r-1-bank");

  // An entrance again: the visitor's own place is forgotten.
  click(document.querySelector('.map-starts [data-from="1"]'));
  expect(lines()).toEqual(["800,1100 310,380"]);
  expect(document.querySelector(".here").hasAttribute("hidden")).toBe(true);
  expect(button.textContent).toBe("I am here");
  expect(location.search).toBe("?store=dior&from=1");

  // A QR code of this floor: it is none of the places, so its dot comes from the server. The journey page gets the same place.
  const scanned = document.documentElement.outerHTML
    .replace("800,1100 310,380|1500,1100 310,380|1137,500 310,380", "800,1100 310,380|1500,1100 310,380|1000,285 310,380")
    .replace(/<g class="here"[^>]*>/, '<g class="here" transform="translate(1000 285)">')
    .replace("<span>I am here</span>", "<span>At the bank</span>");
  fetched.mockResolvedValueOnce({ ok: true, text: async () => scanned });
  scan.mockImplementationOnce((_, found) => found("1-05"));
  click(button);
  click(document.querySelector("[data-scan]"));
  await vi.waitFor(() => expect(button.textContent).toBe("At the bank"));
  expect(lines()).toEqual(["1000,285 310,380"]);
  expect(document.querySelector(".here").getAttribute("transform")).toBe("translate(1000 285)");
  expect(document.querySelector(".legend-route").textContent).toBe("From you");
  expect(document.querySelector("[data-journey]").getAttribute("href")).toBe("/uz/journey?at=1-05");
  expect(location.search).toBe("?store=dior&at=1-05");

  // A code of the other floor: the whole page of that way.
  const assign = vi.spyOn(location, "assign").mockImplementation(() => {});
  scan.mockImplementationOnce((_, found) => found("2-01"));
  click(document.querySelector("[data-scan]"));
  await vi.waitFor(() => expect(assign).toHaveBeenCalledWith("/uz/map?store=dior&at=2-01&first=1"));
});
