// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const themeScript = readFileSync("views/inline/telegram-theme.js", "utf8");
const root = document.documentElement;
const own = () => ["--page", "--surface", "--ink", "--muted"].map((name) => root.style.getPropertyValue(name));

const DARK = { bg_color: "#212121", secondary_bg_color: "#181818", section_bg_color: "#212121", text_color: "#ffffff", hint_color: "#aaaaaa" };
const LIGHT = { bg_color: "#ffffff", secondary_bg_color: "#f0f0f0", text_color: "#000000", hint_color: "#999999" };

// Listeners of one "page" must not hear the taps of the next one.
const listeners = [];
const listen = document.addEventListener.bind(document);
document.addEventListener = (name, callback) => {
  listeners.push([name, callback]);
  listen(name, callback);
};

beforeEach(() => {
  for (const [name, callback] of listeners.splice(0)) document.removeEventListener(name, callback);
  sessionStorage.clear();
  root.removeAttribute("data-dark");
  root.removeAttribute("style");
  root.lang = "uz";
  document.body.innerHTML = "";
  window.happyDOM.setURL("https://mall.example/uz/stores/nike");
});

const openWith = (theme) => {
  const hash = new URLSearchParams({ tgWebAppVersion: "8.0", tgWebAppPlatform: "ios", tgWebAppThemeParams: typeof theme === "string" ? theme : JSON.stringify(theme) });
  window.happyDOM.setURL(`https://mall.example/uz#${hash}`);
  new Function(themeScript)();
};

describe("theme", () => {
  it("takes the colours of a dark Telegram", () => {
    openWith(DARK);
    expect(root.hasAttribute("data-dark")).toBe(true);
    expect(own()).toEqual(["#181818", "#212121", "#ffffff", "#aaaaaa"]);
  });

  it("keeps our own colours in a light Telegram and in an ordinary browser", () => {
    openWith(LIGHT);
    expect(root.hasAttribute("data-dark")).toBe(false);
    expect(own()).toEqual(["", "", "", ""]);
    window.happyDOM.setURL("https://mall.example/uz");
    sessionStorage.clear();
    new Function(themeScript)();
    expect(root.hasAttribute("data-dark")).toBe(false);
  });

  it("uses our dark colours when those of the theme could not be read", () => {
    openWith({ ...DARK, text_color: "#333333" });
    expect(root.hasAttribute("data-dark")).toBe(true);
    expect(own()).toEqual(["", "", "", ""]);
    openWith({ ...DARK, hint_color: "#444444" });
    expect(own()[3]).toBe("#a9b4af");
  });

  it("lets through only plain colours, and survives a broken address", () => {
    openWith({ ...DARK, secondary_bg_color: "url(https://evil.example/a)", section_bg_color: "red;--ink:red" });
    expect(own().slice(0, 2)).toEqual(["#212121", "#212121"]);
    for (const broken of ["{", "null", "5", '"x"']) expect(() => openWith(broken)).not.toThrow();
  });

  it("keeps Telegram's data for the next page, which has none in its address", () => {
    openWith(DARK);
    expect(JSON.parse(sessionStorage.getItem("__telegram__initParams")).tgWebAppVersion).toBe("8.0");
    // A quick tap, before Telegram's own script has arrived: the next page is dark too.
    root.removeAttribute("data-dark");
    window.happyDOM.setURL("https://mall.example/uz/map");
    new Function(themeScript)();
    expect(root.hasAttribute("data-dark")).toBe(true);
  });
});

describe("Mini App", () => {
  function fakeApp(version = 8) {
    const calls = [];
    const events = {};
    const note = (name) => (...args) => void calls.push([name, ...args]);
    const app = {
      themeParams: DARK,
      isVersionAtLeast: (wanted) => version >= Number(wanted.split(".")[0]) + Number(wanted.split(".")[1]) / 100,
      onEvent: (name, callback) => (events[name] = callback),
      BackButton: { show: note("show"), hide: note("hide"), onClick: (callback) => (events.back = callback) },
    };
    for (const name of ["ready", "expand", "setHeaderColor", "setBackgroundColor", "setBottomBarColor", "disableVerticalSwipes", "enableVerticalSwipes", "openTelegramLink", "openLink"]) app[name] = note(name);
    return { app, calls, events, names: () => calls.map(([name]) => name) };
  }
  const load = async () => {
    vi.resetModules();
    new Function(themeScript)();
    return import("../../public/js/telegram.js");
  };

  it("asks telegram.org for nothing in an ordinary browser", async () => {
    document.head.innerHTML = "";
    await load();
    expect(document.head.querySelector("script")).toBeNull();
  });

  it("shows the Back button everywhere except on the home page", async () => {
    const { setUp } = await load();
    const inside = fakeApp();
    setUp(inside.app);
    expect(inside.names()).toContain("show");
    for (const home of ["/uz", "/uz/"]) {
      window.happyDOM.setURL(`https://mall.example${home}`);
      const first = fakeApp();
      setUp(first.app);
      expect(first.names()).toContain("hide");
      expect(first.names()).not.toContain("show");
    }
  });

  it("goes back to our page before, or to the catalogue when the bot opened this page", async () => {
    const { goBack } = await load();
    const back = vi.spyOn(history, "back").mockImplementation(() => {});
    const go = vi.spyOn(location, "replace").mockImplementation(() => {});
    const referrer = vi.spyOn(document, "referrer", "get");

    referrer.mockReturnValue("https://mall.example/uz/stores?q=sharf");
    goBack("uz");
    expect(back).toHaveBeenCalledTimes(1);

    for (const outside of ["", "https://web.telegram.org/", "https://mall.example.evil.example/"]) {
      referrer.mockReturnValue(outside);
      goBack("uz");
      expect(go).toHaveBeenLastCalledWith("/uz/stores");
    }
    expect(back).toHaveBeenCalledTimes(1);

    // The catalogue has now taken the place of the first page. Its referrer is our own page, but there is nothing to go back to.
    referrer.mockReturnValue("https://mall.example/uz/map?store=nike");
    window.happyDOM.setURL("https://mall.example/uz/stores");
    sessionStorage.setItem("__telegram__initParams", '{"tgWebAppVersion":"8.0"}');
    await load();
    goBack("uz");
    expect(back).toHaveBeenCalledTimes(1);
    expect(go).toHaveBeenLastCalledWith("/uz");
    history.replaceState(null, "");
    vi.restoreAllMocks();
  });

  it("sets the button again on a page that comes back from memory", async () => {
    window.happyDOM.setURL("https://mall.example/uz");
    const { setUp } = await load();
    const { app, calls, names } = fakeApp();
    setUp(app);
    calls.length = 0;
    dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
    expect(names().filter((name) => name === "show" || name === "hide")).toEqual(["show", "hide"]);
  });

  it("opens Telegram and other sites outside, and our own pages here", async () => {
    document.body.innerHTML = `<a id="tg" href="https://t.me/shop">1</a><a id="map" href="https://yandex.uz/maps">2</a><a id="own" href="https://mall.example/uz/map">3</a><a id="tel" href="tel:+998711112233">4</a>`;
    const { setUp } = await load();
    const { app, calls } = fakeApp();
    setUp(app);
    calls.length = 0;
    const prevented = [...document.querySelectorAll("a")].map((link) => {
      const event = new MouseEvent("click", { bubbles: true, cancelable: true });
      // happy-dom must not follow the link.
      let ours;
      addEventListener("click", (last) => { ours = last.defaultPrevented; last.preventDefault(); }, { once: true });
      link.dispatchEvent(event);
      return ours;
    });
    expect(prevented).toEqual([true, true, false, false]);
    expect(calls).toEqual([["openTelegramLink", "https://t.me/shop"], ["openLink", "https://yandex.uz/maps"]]);
  });

  it("keeps the Mini App open while the map is moved, and asks an old Telegram for nothing it does not know", async () => {
    document.body.innerHTML = '<div id="map"></div>';
    const { setUp } = await load();
    const fresh = fakeApp();
    setUp(fresh.app);
    expect(fresh.names()).toContain("disableVerticalSwipes");
    const old = fakeApp(6);
    setUp(old.app);
    expect(old.names()).toEqual(["ready", "expand", "show"]);
  });
});
