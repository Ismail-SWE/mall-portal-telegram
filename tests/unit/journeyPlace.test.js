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
// Every test loads the script again: the clicks must not reach the one of the test before.
const add = document.addEventListener.bind(document);
let added = [];
document.addEventListener = (type, listener) => {
  added.push([type, listener]);
  add(type, listener);
};
beforeEach(() => {
  for (const [type, listener] of added) document.removeEventListener(type, listener);
  added = [];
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

const OFFER = '<p data-resume hidden><a href="#"></a></p>';
const step = (address) => {
  const link = document.createElement("a");
  link.href = address;
  link.setAttribute("data-step", "");
  document.getElementById("journey").append(link);
  link.click();
};

it("closing the question keeps the waiting journey and offers it", async () => {
  keep("?stores=gucci,lego&done=gucci");
  await open("/uz/journey?where=1", page(""), page("", OFFER));
  step("/uz/journey");
  await vi.waitFor(() => expect(document.querySelector("[data-resume]")?.hidden).toBe(false));
  expect(kept()).toBe("?stores=gucci,lego&done=gucci");
});

it("a removed last store does not come back with the next place", async () => {
  await open("/uz/journey?stores=lego&at=1-03", page("data-walking", SIGN), page("data-walking data-nowhere", SIGN));
  expect(kept()).toBe("?stores=lego");
  step("/uz/journey?at=1-03");
  await vi.waitFor(() => expect(location.search).toBe("?at=1-03"));
  expect(kept()).toBeUndefined();
});

it("a new place goes on with the journey seen last, not with an older one that is only offered", async () => {
  keep("?stores=gucci,lego&done=gucci");
  await open("/uz/journey?stores=prada,dior&at=1-03", page("data-walking", SIGN + OFFER));
  expect(kept()).toBe("?stores=gucci,lego&done=gucci");
  await open("/uz/journey?at=2-01", page("data-walking data-nowhere"));
  await vi.waitFor(() => expect(location.search).toBe("?stores=prada,dior&at=2-01"));
});

it("a place chosen while a step is on its way is not lost, and the camera does not stay open behind the new step", async () => {
  await open("/uz/journey?stores=gucci,lego", page("data-walking", '<dialog id="camera"></dialog>'));
  const camera = document.getElementById("camera");
  camera.showModal();
  step("/uz/journey?stores=gucci,lego&done=gucci");
  document.getElementById("point").click();
  await vi.waitFor(() => expect(location.search).toBe("?stores=gucci,lego&done=gucci&at=1-04"));
  expect(camera.open).toBe(false);
  expect(document.querySelector(".qr-toast").textContent).toBe("Saved: 1");
});
