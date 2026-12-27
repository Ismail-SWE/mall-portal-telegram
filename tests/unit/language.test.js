// @vitest-environment happy-dom
import { beforeEach, expect, it } from "vitest";

document.body.innerHTML = '<div class="language"><span>uz</span><a id="switch" href="#ru">ru</a></div>';
await import("../../public/js/language.js");
const box = document.querySelector(".language");
const click = (keys) => box.querySelector("a").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...keys }));

beforeEach(() => dispatchEvent(new Event("pageshow")));

it("slides over on a tap and is back in its place when the page returns", () => {
  click();
  expect(box.hasAttribute("data-moving")).toBe(true);
  dispatchEvent(new Event("pageshow"));
  expect(box.hasAttribute("data-moving")).toBe(false);
});

it("stays where it is when the other language opens in a new tab", () => {
  click({ ctrlKey: true });
  click({ metaKey: true });
  expect(box.hasAttribute("data-moving")).toBe(false);
});
