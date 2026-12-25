// The site as a Telegram Mini App: colours of the bars, the Back button, links to other sites, the edges of the screen.
// In an ordinary browser this file does nothing and asks telegram.org for nothing.
const SDK = "https://telegram.org/js/telegram-web-app.js";

// The first address of a Mini App carries Telegram's data; telegram-theme.js (in <head>) kept it for the next pages.
// A mark of the browser itself is not enough: links opened inside a Telegram chat have it too, but no Mini App around them.
function isMiniApp() {
  try {
    return Boolean(JSON.parse(sessionStorage.getItem("__telegram__initParams"))?.tgWebAppVersion);
  } catch {
    return false;
  }
}

if (isMiniApp()) {
  const script = document.createElement("script");
  script.src = SDK;
  script.onload = () => setUp(window.Telegram.WebApp);
  // Without it the pages still work, only without the additions below.
  document.head.append(script);
}

export function setUp(app) {
  const root = document.documentElement;
  const lang = root.lang;

  app.ready();
  app.expand();

  // Telegram's bars above and below the page take the colours of the page.
  const paint = () => {
    window.useTelegramTheme(app.themeParams);
    const colours = getComputedStyle(root);
    const colour = (name) => colours.getPropertyValue(name).trim();
    if (app.isVersionAtLeast("6.9")) {
      app.setHeaderColor(colour("--surface"));
      app.setBackgroundColor(colour("--page"));
    }
    if (app.isVersionAtLeast("7.10")) app.setBottomBarColor(colour("--surface"));
  };
  paint();
  app.onEvent("themeChanged", paint);

  const fullscreen = () => root.toggleAttribute("data-fullscreen", Boolean(app.isFullscreen));
  fullscreen();
  app.onEvent("fullscreenChanged", fullscreen);

  // Moving the map down with a finger must not close the Mini App.
  const swipes = () => {
    if (!app.isVersionAtLeast("7.7")) return;
    if (document.getElementById("map")) app.disableVerticalSwipes();
    else app.enableVerticalSwipes();
  };
  swipes();

  const isHome = location.pathname.replace(/\/$/, "") === `/${lang}`;
  const backButton = () => (isHome ? app.BackButton.hide() : app.BackButton.show());
  backButton();
  app.BackButton.onClick(() => goBack(lang));

  // A page that comes back from the browser's memory does not run its scripts again, but the button belongs to the page before.
  // The opposite first: Telegram's script sends nothing when it believes that nothing changed.
  addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    if (isHome) app.BackButton.show();
    else app.BackButton.hide();
    backButton();
    swipes();
    paint();
  });

  // Otherwise t.me and the city map would open inside the Mini App, without a way back.
  document.addEventListener("click", (event) => {
    const link = event.target.closest?.("a[href^='https://']");
    if (!link || link.origin === location.origin || event.defaultPrevented) return;
    event.preventDefault();
    if (link.hostname === "t.me") app.openTelegramLink(link.href);
    else app.openLink(link.href);
  });
}

// The page before this one, with its filters. The bot can also open a store or the map directly: then there is no page before,
// and the button leads to the catalogue (from the catalogue to the home page).
export function goBack(lang) {
  if (cameFromOurPage()) return history.back();
  const catalogue = `/${lang}/stores`;
  location.assign(location.pathname === catalogue ? `/${lang}` : catalogue);
}

function cameFromOurPage() {
  return document.referrer.startsWith(`${location.origin}/`);
}
