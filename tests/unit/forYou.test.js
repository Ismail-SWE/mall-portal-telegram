// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const HTML = `
<section id="for-you" data-url="/uz/for-you" data-styles="/css/for-you.css" hidden><h2 id="for-you-title" tabindex="-1"></h2><a id="edit" href="#my-interests"></a><div class="for-you-inside"></div></section>
<dialog id="questions">
  <div data-step="1"><button data-skip></button><h2 id="question-1" tabindex="-1"></h2><button data-aim="gifts" aria-pressed="false"></button><button data-aim="explore" aria-pressed="false"></button></div>
  <form data-step="2" hidden><h2 id="question-2" tabindex="-1"></h2><input type="checkbox" name="category" value="sweets"><input type="checkbox" name="category" value="kids"><button type="button" data-back></button></form>
</dialog>
<dialog id="interests"><form><button type="button" data-close></button><input type="radio" name="aim" value="shopping"><input type="radio" name="aim" value="gifts"><input type="checkbox" name="category" value="sweets"><input type="checkbox" name="category" value="kids"></form><button data-delete></button></dialog>
<p id="interests-said" data-deleted="Deleted"></p><input id="q">`;
const $ = (selector) => document.querySelector(selector);
const saved = () => JSON.parse(localStorage.getItem("interests"));
const settle = () => vi.advanceTimersByTimeAsync(2000);
const submit = (dialog) => $(`${dialog} form`).dispatchEvent(new Event("submit", { cancelable: true }));
let told;
const hear = ({ detail }) => told.push(detail);

async function open(address = "/uz") {
  vi.resetModules();
  document.body.innerHTML = HTML;
  document.head.innerHTML = "";
  history.replaceState(null, "", address);
  await import("../../public/js/for-you.js");
  await settle();
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  told = [];
  document.addEventListener("questions", hear);
  Element.prototype.scrollIntoView = vi.fn();
  // The style file "arrives" at once.
  const append = document.head.append.bind(document.head);
  vi.spyOn(document.head, "append").mockImplementation((link) => {
    append(link.tagName === "LINK" ? Object.assign(document.createElement("meta"), { name: link.href }) : link);
    link.onload?.();
  });
  vi.stubGlobal("fetch", vi.fn(async () => new Response("<ul><li>Dior</li></ul>")));
});
afterEach(() => {
  document.removeEventListener("questions", hear);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it("asks on the first visit, keeps the answers in the browser and shows the section", async () => {
  await open();
  expect($("#questions").open).toBe(true);
  expect(fetch).not.toHaveBeenCalled();
  $("[data-aim=gifts]").click();
  expect($('[data-step="1"]').hidden).toBe(true);
  for (const box of document.querySelectorAll("#questions [name=category]")) box.checked = true;
  submit("#questions");
  await settle();
  expect(saved()).toEqual({ aim: "gifts", categories: ["sweets", "kids"] });
  // Sorted: the order of ticking makes no second address.
  expect(fetch).toHaveBeenCalledWith("/uz/for-you?aim=gifts&categories=kids%2Csweets");
  expect($("#for-you").hidden).toBe(false);
  expect($(".for-you-inside").textContent).toBe("Dior");
  expect(told).toEqual([{ act: "shown" }, { act: "answered", aim: "gifts", categories: ["sweets", "kids"] }]);

  await open();
  expect($("#questions").open).toBe(false);
  expect($("#for-you").hidden).toBe(false);
});

it("after skipping, or the Escape key, the home page is as before and nobody asks again", async () => {
  for (const leave of [() => $("[data-skip]").click(), () => $("#questions").dispatchEvent(new Event("cancel", { cancelable: true }))]) {
    localStorage.clear();
    told = [];
    await open();
    leave();
    expect($("#questions").open).toBe(false);
    expect(told).toEqual([{ act: "shown" }, { act: "skipped" }]);
    await open();
    expect($("#questions").open).toBe(false);
    expect($("#for-you").hidden).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
  }
});

it("does not interrupt somebody who is typing, and does not ask where nothing can be kept", async () => {
  const opened = open();
  $("#q").focus();
  await opened;
  expect($("#questions").open).toBe(false);
  expect(saved()).toBeNull();

  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => { throw new Error("closed"); } });
  await open();
  expect($("#questions").open).toBe(false);
});

it("my interests: change, choose nothing, delete", async () => {
  localStorage.setItem("interests", JSON.stringify({ aim: "gifts", categories: ["kids"] }));
  await open();
  $("#edit").click();
  await settle();
  expect($("#interests").open).toBe(true);
  expect($("#interests [value=gifts]").checked).toBe(true);
  expect($("#interests [value=kids]").checked).toBe(true);
  $("#interests [value=sweets]").checked = true;
  submit("#interests");
  await settle();
  expect(saved()).toEqual({ aim: "gifts", categories: ["sweets", "kids"] });
  // A change is not a new answer for the statistics.
  expect(told).toEqual([]);

  $("#edit").click();
  await settle();
  $("[data-delete]").click();
  expect(saved()).toEqual({ skipped: true });
  expect($("#for-you").hidden).toBe(true);
  expect($("#interests-said").textContent).toBe("Deleted");

  // From another page, after the deletion: nothing is ticked.
  await open("/uz#my-interests");
  expect($("#interests").open).toBe(true);
  expect(location.hash).toBe("");
  expect(document.querySelectorAll("#interests :checked")).toHaveLength(0);
  submit("#interests");
  expect(saved()).toEqual({ skipped: true });
});

it("coming back to a page from the browser's memory does not show what was deleted meanwhile", async () => {
  localStorage.setItem("interests", JSON.stringify({ aim: "gifts", categories: ["kids"] }));
  await open();
  expect($("#for-you").hidden).toBe(false);
  localStorage.setItem("interests", '{"skipped":true}');
  dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
  expect($("#for-you").hidden).toBe(true);
});

it("without an answer of the server the home page stays complete", async () => {
  fetch.mockResolvedValue(new Response("", { status: 503 }));
  localStorage.setItem("interests", JSON.stringify({ aim: "gifts", categories: ["kids"] }));
  await open();
  expect($("#for-you").hidden).toBe(true);
  expect($("#questions").open).toBe(false);
});

it("a broken record counts as no answer", async () => {
  for (const broken of ["{", "7", '{"aim":1,"categories":"x"}']) {
    localStorage.setItem("interests", broken);
    await open();
    expect($("#questions").open, broken).toBe(true);
  }
});
