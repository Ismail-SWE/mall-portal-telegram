// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const PAGE = `<form><input name="q"><button></button><div id="suggest"><p data-word hidden></p><ul></ul><a data-category hidden><span></span></a>
<template><li><a href="/"><img src="/"><b data-field="name"></b></a></li></template></div><p id="suggest-said" data-text="Takliflar soni: {n}"></p></form><a id="outside" href="/"></a>`;
const $ = (selector) => document.querySelector(selector);
const store = (name) => ({ name, url: `/uz/stores/${name}`, imageUrl: "/i.webp" });
const guess = { before: "Balki siz ", text: "krossovka", after: " demoqchidirsiz?", maybe: [] };
let answer;
let isOpen;

async function type(q) {
  $("input").value = q;
  $("input").dispatchEvent(new Event("input", { bubbles: true }));
  await vi.advanceTimersByTimeAsync(400);
}
const press = (key) => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  isOpen = false;
  document.body.innerHTML = PAGE;
  document.documentElement.lang = "uz";
  // happy-dom knows the attribute, but does not open anything.
  HTMLElement.prototype.showPopover = () => void (isOpen = true);
  HTMLElement.prototype.hidePopover = () => void (isOpen = false);
  answer = { stores: ["adidas", "nike"].map(store), guess, category: { name: "Oyoq kiyim", url: "/uz/stores?category=shoes" } };
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(answer)));
  await import("../../public/js/suggest.js");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("asks once after a pause, and not for one letter", async () => {
  await type("k");
  expect(fetch).not.toHaveBeenCalled();
  for (const q of ["kr", "kra", "kras"]) {
    $("input").value = q;
    $("input").dispatchEvent(new Event("input"));
  }
  await vi.advanceTimersByTimeAsync(400);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[0][0]).toBe("/api/search?q=kras&lang=uz");
});

it("shows the word, four stores at most and the category", async () => {
  answer.stores = ["a", "b", "c", "d", "e"].map(store);
  await type("krasovka");
  expect(isOpen).toBe(true);
  expect($("[data-word]").textContent).toBe("Balki siz krossovka demoqchidirsiz?");
  expect($("ul").children).toHaveLength(4);
  expect($("[data-category]").getAttribute("href")).toBe("/uz/stores?category=shoes");
  expect($("#suggest-said").textContent).toBe("Balki siz krossovka demoqchidirsiz? Takliflar soni: 4");
});

it("closes when nothing fits, when the server refuses, and when the text is deleted", async () => {
  await type("krasovka");
  answer = { stores: [] };
  await type("noutbuk");
  expect(isOpen).toBe(false);
  answer = { stores: [store("nike")] };
  await type("nike");
  expect(isOpen).toBe(true);
  vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 429 })));
  await type("nikee");
  expect(isOpen).toBe(false);
  await type("");
  expect(isOpen).toBe(false);
});

it("goes through the list with the arrows; Escape closes it and keeps the text", async () => {
  $("input").focus();
  await type("krasovka");
  press("ArrowDown");
  expect(document.activeElement.textContent).toBe("adidas");
  press("ArrowUp");
  press("ArrowUp");
  expect(document.activeElement).toBe($("[data-category]"));
  press("Escape");
  expect(isOpen).toBe(false);
  expect(document.activeElement).toBe($("input"));
  expect($("input").value).toBe("krasovka");
});

it("closes when somewhere else is tapped", async () => {
  // The scripts of the tests above still listen on this document, so only this field is asked.
  await type("krasovka");
  $("ul a").dispatchEvent(new Event("pointerdown", { bubbles: true }));
  expect($("input").getAttribute("aria-expanded")).toBe("true");
  $("#outside").dispatchEvent(new Event("pointerdown", { bubbles: true }));
  expect($("input").getAttribute("aria-expanded")).toBe("false");
});
