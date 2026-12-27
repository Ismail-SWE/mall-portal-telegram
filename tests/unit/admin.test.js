// @vitest-environment happy-dom
import { expect, it, vi } from "vitest";

// What public/js/admin.js adds to the pages of the admin panel.
it("filters the list without a reload, shows the chosen picture and the password, and sends a form once", async () => {
  history.replaceState(null, "", "/admin/stores?floor=2&done=saved");
  // The style itself is not needed, only its address.
  window.happyDOM.settings.handleDisabledFileLoadingAsSuccess = true;
  document.head.innerHTML = '<link rel="stylesheet" href="/css/admin.css?v=7">';
  document.body.innerHTML = `
    <p class="toast"><span>Do'kon saqlandi.</span></p>
    <form class="filters" action="/admin/stores"><input name="q"><select name="floor"><option value="" selected></option></select></form>
    <form class="dates"><input type="hidden" name="period" value="dates"><input name="from" value="2026-12-01"></form>
    <div id="list">old</div>
    <fieldset class="pictures"><div class="picture-now"><img hidden></div><label id="none"><input type="radio" name="imageUrl" value="" checked></label>
      <div class="picture-scroll"><div class="picture-list"><label><input id="shoes" type="radio" name="imageUrl" value="/a.webp"><img src="/a.webp?v=7"></label></div></div></fieldset>
    <form id="save"></form><p><input id="password" type="password"></p>`;
  const fetch = vi.fn(async () => new Response('<html><body><form class="dates"><input type="hidden" name="period" value="dates"><input type="hidden" name="q" value="nike"><input name="from"></form><div id="list">new</div></body></html>'));
  vi.stubGlobal("fetch", fetch);
  await import("../../public/js/admin.js");

  expect(location.search).toBe("?floor=2");
  document.querySelector(".toast button").click();
  expect(document.querySelector(".toast")).toBeNull();

  const search = document.querySelector("[name=q]");
  search.value = "nike";
  search.dispatchEvent(new Event("input", { bubbles: true }));
  await vi.waitFor(() => expect(document.querySelector("#list").textContent).toBe("new"));
  expect(fetch.mock.calls.map(([address]) => address)).toEqual(["/admin/stores?q=nike"]);
  expect(location.search).toBe("?q=nike");

  // The form for the dates carries the filter along, and keeps what was typed in it.
  expect([...new FormData(document.querySelector(".dates"))]).toEqual([["period", "dates"], ["q", "nike"], ["from", "2026-12-01"]]);

  const large = document.querySelector(".picture-now img");
  document.querySelector("#shoes").dispatchEvent(new Event("change", { bubbles: true }));
  expect([large.hidden, large.src.endsWith("/a.webp?v=7")]).toEqual([false, true]);
  document.querySelector("#none input").dispatchEvent(new Event("change", { bubbles: true }));
  expect(large.hidden).toBe(true);

  const password = document.querySelector("#password");
  password.nextElementSibling.click();
  expect(password.type).toBe("text");
  password.nextElementSibling.click();
  expect(password.type).toBe("password");

  const send = () => {
    const event = new Event("submit", { bubbles: true, cancelable: true });
    document.querySelector("#save").dispatchEvent(event);
    return event.defaultPrevented;
  };
  vi.useFakeTimers();
  expect([send(), send()]).toEqual([false, true]);
  // A save that was stopped must not leave the button dead.
  vi.advanceTimersByTime(10_000);
  expect(send()).toBe(false);
  vi.useRealTimers();
});
