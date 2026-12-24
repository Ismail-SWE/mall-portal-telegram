// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

// Telegram's browser and phones saving their battery may refuse to start a video. These tests force every answer.
let answer; // "plays", "refused" or "interrupted"
let play;
let seen; // Tells the script whether the banner is on the screen.

const video = () => document.querySelector("video");
const moving = () => document.querySelector("img.moving");
const settle = () => new Promise((resolve) => setTimeout(resolve));

// The animated picture is only an Image() until it has loaded. happy-dom loads no files, so the test says when.
let pictures;
// Listeners of one "page" must not hear the events of the next one.
let listeners;

async function open({ calm = false, paused = false, phone = false } = {}) {
  vi.stubGlobal("matchMedia", (query) => ({ matches: query.includes("max-width") ? phone : calm }));
  if (paused) sessionStorage.setItem("paused", "yes");
  document.body.innerHTML = `<div data-video="/video/mall.mp4" data-video-small="/video/mall-small.mp4"><img src="/img/3d/mall.webp">
    <button data-pause="Pause" data-play="Play"><i></i><i></i></button></div>`;
  // Two scripts with their own state: every test loads them again, like a new page.
  vi.resetModules();
  await import("../../public/js/hero.js");
  if (document.readyState !== "complete") dispatchEvent(new Event("load"));
}

beforeEach(() => {
  sessionStorage.clear();
  answer = "plays";
  pictures = [];
  listeners = [];
  for (const target of [globalThis, document]) {
    const add = target.addEventListener;
    vi.spyOn(target, "addEventListener").mockImplementation((...args) => {
      listeners.push([target, args]);
      add.apply(target, args);
    });
  }
  play = vi.fn(async function () {
    if (answer === "refused") throw new DOMException("no gesture", "NotAllowedError");
    if (answer === "interrupted") throw new DOMException("pause() was called", "AbortError");
    this.dispatchEvent(new Event("playing"));
  });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(play);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.stubGlobal("navigator", { hardwareConcurrency: 8 });
  vi.stubGlobal("Image", function () {
    const picture = document.createElement("img");
    pictures.push(picture);
    return picture;
  });
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback) {
        seen = (isIntersecting) => callback([{ isIntersecting }]);
      }
      observe() {}
    },
  );
});

afterEach(() => {
  for (const [target, args] of listeners) target.removeEventListener(...args);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("starts by itself, silent and inside the page, and does not download the animated picture", async () => {
  await open();
  seen(true);
  for (const name of ["muted", "autoplay", "playsinline", "loop"]) expect(video().hasAttribute(name), name).toBe(true);
  await settle();
  expect(video().classList.contains("playing")).toBe(true);
  expect(pictures).toHaveLength(0);
});

it.each([
  [true, "/video/mall-small.mp4"],
  [false, "/video/mall.mp4"],
])("a phone (%s) downloads %s", async (phone, address) => {
  await open({ phone });
  expect(video().getAttribute("src")).toBe(address);
});

it("shows the animated picture when the video is refused", async () => {
  answer = "refused";
  await open();
  seen(true);
  await settle();
  expect(pictures.map((picture) => picture.getAttribute("src"))).toEqual(["/video/mall.webp"]);
  pictures[0].dispatchEvent(new Event("load"));
  expect(moving()?.hidden).toBe(false);
  expect(video().classList.contains("playing")).toBe(false);
});

it.each([
  ["the video is ready", () => video().dispatchEvent(new Event("canplay"))],
  ["the page is visible again", () => document.dispatchEvent(new Event("visibilitychange"))],
  ["the visitor touches the page", () => dispatchEvent(new Event("touchend"))],
  ["the visitor scrolls", () => dispatchEvent(new Event("scroll"))],
])("tries a refused video again when %s", async (_when, happen) => {
  answer = "refused";
  await open();
  seen(true);
  await settle();
  answer = "plays";
  happen();
  await settle();
  expect(video().classList.contains("playing")).toBe(true);
  expect(pictures).toHaveLength(1);
});

it("does not take its own pause() for a refusal", async () => {
  answer = "interrupted";
  await open();
  seen(true);
  await settle();
  expect(pictures).toHaveLength(0);
});

it("shows the animated picture when the video file is broken", async () => {
  await open();
  video().dispatchEvent(new Event("error"));
  expect(document.querySelector("video")).toBeNull();
  expect(pictures).toHaveLength(1);
});

it("the pause button also stops the animated picture", async () => {
  answer = "refused";
  await open();
  seen(true);
  await settle();
  pictures[0].dispatchEvent(new Event("load"));
  document.querySelector("button").click();
  expect(moving()?.hidden).toBe(true);
});

it("a remembered pause is respected", async () => {
  await open({ paused: true });
  seen(true);
  dispatchEvent(new Event("touchend"));
  await settle();
  expect(play).not.toHaveBeenCalled();
  expect(video().hasAttribute("autoplay")).toBe(false);
});

it("with Reduce Motion nothing is loaded and nothing moves", async () => {
  await open({ calm: true });
  dispatchEvent(new Event("touchend"));
  await settle();
  expect(document.querySelector("video")).toBeNull();
  expect(pictures).toHaveLength(0);
});
