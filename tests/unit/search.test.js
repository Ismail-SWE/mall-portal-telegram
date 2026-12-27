// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const HIT = '<li><a class="hit" href="/"><img src="/"><span><b data-field="name"></b><span data-field="category"></span></span></a></li>';
const GUESS = `<div data-guess hidden><p><span data-before></span><a data-word></a><span data-after></span><small data-note></small></p><ul data-maybe></ul><template>${HIT}</template></div>`;
const page = (guess) => `<a id="switch" href="/ru/stores"></a><form id="filters"><input name="q"></form>
<section id="results" data-failed="failed"><span data-count></span><a data-clear></a><p data-error></p>${guess}<ul class="cards"></ul><div data-empty hidden></div>
<template><li><a class="card-link" data-field="name"></a><a data-map></a><img></li></template></section>`;
const $ = (selector) => document.querySelector(selector);
const store = (name) => ({ name, category: "Oyoq kiyim", url: `/uz/stores/${name}`, mapUrl: "/m", imageUrl: "/i.webp" });

async function type(q, answer, guess = GUESS) {
  vi.resetModules();
  document.body.innerHTML = page(guess);
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(answer)));
  await import("../../public/js/search.js");
  $("input").value = q;
  $("form").dispatchEvent(new Event("input"));
  await vi.advanceTimersByTimeAsync(400);
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("shows the corrected word above its stores", async () => {
  await type("krasovka", { stores: [store("adidas")], guess: { before: "Balki siz ", text: "krossovka", after: "?", note: "n", url: "/uz/stores?q=krossovka", maybe: [] } });
  expect($("[data-guess]").hidden).toBe(false);
  expect($("[data-guess] p").textContent).toBe("Balki siz krossovka?n");
  expect($("[data-word]").getAttribute("href")).toBe("/uz/stores?q=krossovka");
  expect($("[data-empty]").hidden).toBe(true);
  expect($(".cards").children).toHaveLength(1);
});

it("asks about stores without calling them results, and never runs a name as HTML", async () => {
  const evil = "<img src=x onerror=alert(1)>";
  await type("nkie", { stores: [], guess: { before: "", text: evil, after: "", note: "", url: "/", maybe: [store(evil)] } });
  expect($(".cards").children).toHaveLength(0);
  expect($("[data-maybe] b").textContent).toBe(evil);
  expect($("[data-word]").children).toHaveLength(0);
  expect($("[data-empty]").hidden).toBe(true);
});

it("hides the question when the next text needs none", async () => {
  await type("noutbuk", { stores: [] });
  expect($("[data-guess]").hidden).toBe(true);
  expect($("[data-empty]").hidden).toBe(false);
});

it("works without the question when Smart Search is off", async () => {
  await type("krasovka", { stores: [] }, "");
  expect($("[data-empty]").hidden).toBe(false);
  expect($("[data-error]").textContent).toBe("");
});
