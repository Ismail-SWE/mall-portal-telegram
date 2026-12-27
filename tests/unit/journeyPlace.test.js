// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const page = (attributes, inside = "") => `<div id="journey" data-updated="Saved: {n}" ${attributes}><h1>Journey</h1>${inside}
  <button data-scan hidden></button><a id="point" href="/uz/journey?at=1-04" data-step data-place="1-04"></a></div>`;
const SIGN = '<svg><g class="qr-place"></g></svg>';
const keep = (query) => localStorage.setItem("journey", JSON.stringify({ query, at: Date.now() }));
const kept = () => JSON.parse(localStorage.getItem("journey"))?.query;

async function open(address, html, answer = page("data-walking", SIGN)) {
  document.body.innerHTML = `<a id="switch" href="/ru/journey"></a>${html}`;
  history.replaceState(null, "", address);
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, text: async () => `<html><body>${answer}</body></html>` })));
  vi.resetModules();
  await import("../../public/js/journey.js");
}
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});
afterEach(() => vi.unstubAllGlobals());

it("a code scanned with the camera of the phone goes on with the waiting journey: same stores, same visits", async () => {
  keep("?stores=gucci,lego,nike&done=gucci&from=1");
  await open("/uz/journey?at=2-01", page("data-walking data-nowhere"));
  await vi.waitFor(() => expect(document.querySelector(".qr-toast")?.textContent).toBe("Saved: 1"));
  expect(location.search).toBe("?stores=gucci,lego,nike&done=gucci&from=1&at=2-01");
  expect(document.getElementById("journey").hasAttribute("data-continued")).toBe(true);
  // The place itself is not kept.
  expect(kept()).toBe("?stores=gucci,lego,nike&done=gucci&from=1");
});

it("without a journey the place stays what it is, and is not kept", async () => {
  await open("/uz/journey?at=2-01", page("data-walking data-nowhere"));
  expect(fetch).not.toHaveBeenCalled();
  expect(kept()).toBeUndefined();
});

it("marking a place by hand changes only the place, not the stores in the address", async () => {
  keep("?stores=prada");
  await open("/uz/journey?stores=gucci,lego&done=gucci&at=1-01&floor=2", page("data-walking", SIGN));
  document.getElementById("point").click();
  await vi.waitFor(() => expect(location.search).toBe("?stores=gucci,lego&done=gucci&at=1-04"));
  expect(document.getElementById("journey").hasAttribute("data-continued")).toBe(false);
  expect(kept()).toBe("?stores=gucci,lego&done=gucci");
});

it("asking for the place does not forget the waiting journey", async () => {
  keep("?stores=gucci,lego");
  await open("/uz/journey?where=1", page("", '<a id="map" href="/uz/journey?where=map" data-step></a>'), page(""));
  document.getElementById("map").click();
  await vi.waitFor(() => expect(location.search).toBe("?where=map"));
  document.getElementById("point").click();
  await vi.waitFor(() => expect(location.search).toBe("?stores=gucci,lego&at=1-04"));
});

it("a place that does not exist gives no message of success", async () => {
  await open("/uz/journey?stores=gucci", page("data-walking"), page("data-walking"));
  document.getElementById("point").click();
  await vi.waitFor(() => expect(location.search).toContain("at=1-04"));
  expect(document.querySelector(".qr-toast")).toBeNull();
});

it("the button of the camera is only for phones and tablets", async () => {
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: () => {} } });
  await open("/uz/journey?where=1", page(""));
  expect(document.querySelector("[data-scan]").hidden).toBe(true);
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  await open("/uz/journey?where=1", page(""));
  expect(document.querySelector("[data-scan]").hidden).toBe(false);
});
