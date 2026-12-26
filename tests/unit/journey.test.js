// @vitest-environment happy-dom
import { expect, it, vi } from "vitest";

const walking = (name, attributes = "data-walking") => `<div id="journey" ${attributes}><div class="journey-next"><h2 tabindex="-1">${name}</h2></div>
  <svg><a id="store" href="/uz/journey?stores=gucci,lego,dior&done=gucci&from=1" data-step></a></svg><a id="step" href="/uz/journey?stores=gucci,lego&done=gucci&from=1" data-step>Bordim</a><a id="cancel" href="#" data-end>Bekor</a></div>`;
const tap = (id) => {
  const event = new MouseEvent("click", { bubbles: true, cancelable: true });
  document.getElementById(id).dispatchEvent(event);
  return event.defaultPrevented;
};

it("puts the next step into the page, remembers it on this phone, and forgets it after the end", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, text: async () => `<html><body>${walking("LEGO")}</body></html>` })));
  document.body.innerHTML = `<a id="switch" href="/ru/journey">Русский</a>${walking("Gucci")}`;
  history.replaceState(null, "", "/uz/journey?stores=gucci,lego&from=1");
  const { saved } = await import("../../public/js/journey.js");
  expect(saved()).toBe("?stores=gucci,lego&from=1");

  expect(tap("step")).toBe(true);
  // The second tap of an impatient finger does nothing.
  tap("step");
  await vi.waitFor(() => expect(document.querySelector("h2").textContent).toBe("LEGO"));
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(location.search).toBe("?stores=gucci,lego&done=gucci&from=1");
  expect(document.getElementById("switch").getAttribute("href")).toBe("/ru/journey?stores=gucci,lego&done=gucci&from=1");
  expect(saved()).toBe(location.search);
  // Tomorrow nobody wants to go on with it.
  expect(saved(Date.now() + 13 * 60 * 60 * 1000)).toBeNull();

  // A store in the drawing: the browser gives no plain address for links inside an SVG.
  Object.defineProperty(document.getElementById("store"), "href", { value: { baseVal: "" } });
  tap("store");
  await vi.waitFor(() => expect(location.search).toBe("?stores=gucci,lego,dior&done=gucci&from=1"));

  // Taking back the only visit is a step of the same journey: the older state is not offered again.
  document.getElementById("step").setAttribute("href", "/uz/journey?stores=gucci,lego&from=1");
  await vi.waitFor(() => expect(tap("step") && location.search).toBe("?stores=gucci,lego&from=1"));
  expect(saved()).toBe("?stores=gucci,lego&from=1");

  tap("cancel");
  expect(saved()).toBeNull();
});
