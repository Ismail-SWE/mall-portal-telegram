// @vitest-environment happy-dom
import { beforeEach, expect, it, vi } from "vitest";

beforeEach(() => {
  sessionStorage.clear();
  vi.resetModules();
});

const open = async (late) => {
  document.body.innerHTML = `<details class="helper"${late ? " data-late" : ""}><summary><span class="helper-hello"></span></summary><nav class="helper-panel"></nav></details>`;
  await import("../../public/js/helper.js");
  return document.querySelector(".helper");
};
const scroll = (top) => {
  vi.stubGlobal("scrollY", top);
  dispatchEvent(new Event("scroll"));
};

it("waits on the home page for a little scrolling, and is away again at the top", async () => {
  scroll(0);
  const robot = await open(true);
  expect(robot.hasAttribute("data-late")).toBe(false);
  expect(robot.hasAttribute("data-away")).toBe(true);
  scroll(200);
  expect(robot.hasAttribute("data-away")).toBe(false);
  scroll(0);
  expect(robot.hasAttribute("data-away")).toBe(true);
});

it("is there at once on the other pages", async () => {
  scroll(0);
  expect((await open(false)).hasAttribute("data-away")).toBe(false);
});
