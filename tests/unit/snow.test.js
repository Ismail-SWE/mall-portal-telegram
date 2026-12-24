// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

// happy-dom cannot draw, so a pretend pen counts the flakes. The test itself says when the next frame comes.
let frames;
let pen;
let listeners;

const snow = () => document.querySelector("canvas.snow");
function nextFrame(now) {
  const waiting = [...frames.values()];
  frames.clear();
  for (const draw of waiting) draw(now);
}

async function open({ calm = false, device = { hardwareConcurrency: 8 } } = {}) {
  vi.stubGlobal("matchMedia", () => ({ matches: calm }));
  vi.stubGlobal("navigator", device);
  document.body.innerHTML = '<button data-pause="Pause" data-play="Play"><i></i><i></i></button>';
  vi.resetModules();
  await import("../../public/js/snow.js");
  if (document.readyState !== "complete") dispatchEvent(new Event("load"));
}

beforeEach(() => {
  sessionStorage.clear();
  frames = new Map();
  listeners = [];
  let id = 0;
  vi.stubGlobal("requestAnimationFrame", (draw) => (frames.set(++id, draw), id));
  vi.stubGlobal("cancelAnimationFrame", (one) => frames.delete(one));
  pen = { drawImage: vi.fn() };
  for (const name of ["clearRect", "setTransform", "translate", "rotate", "beginPath", "moveTo", "lineTo", "stroke"]) pen[name] = () => {};
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(pen);
  for (const target of [globalThis, document]) {
    const add = target.addEventListener;
    vi.spyOn(target, "addEventListener").mockImplementation((...args) => {
      listeners.push([target, args]);
      add.apply(target, args);
    });
  }
});

afterEach(() => {
  for (const [target, args] of listeners) target.removeEventListener(...args);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("falls by itself, and screen readers do not see it", async () => {
  await open();
  expect(snow().getAttribute("aria-hidden")).toBe("true");
  nextFrame(1000);
  const before = pen.drawImage.mock.calls.map((call) => call[2]);
  pen.drawImage.mockClear();
  nextFrame(1050);
  const after = pen.drawImage.mock.calls.map((call) => call[2]);
  expect(after.length).toBeGreaterThan(20);
  expect(after.some((y, index) => y > before[index])).toBe(true);
});

it("the pause button stops and hides it, and starts it again", async () => {
  await open();
  const button = document.querySelector("button");
  expect(button.hidden).toBe(false);
  button.click();
  expect(snow().hidden).toBe(true);
  expect(frames.size).toBe(0);
  button.click();
  expect(snow().hidden).toBe(false);
  expect(frames.size).toBe(1);
});

it("a pause from the page before is remembered", async () => {
  sessionStorage.setItem("paused", "yes");
  await open();
  expect(snow().hidden).toBe(true);
  expect(frames.size).toBe(0);
});

it("does not work while the tab is hidden", async () => {
  await open();
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(frames.size).toBe(0);
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(frames.size).toBe(1);
});

it.each([
  ["reduced motion", { calm: true }],
  ["a weak phone", { device: { hardwareConcurrency: 2 } }],
  ["data saving", { device: { hardwareConcurrency: 8, connection: { saveData: true } } }],
])("there is no snow and no button with %s", async (_, options) => {
  await open(options);
  expect(snow()).toBeNull();
  expect(document.querySelector("button").hidden).toBe(true);
});
