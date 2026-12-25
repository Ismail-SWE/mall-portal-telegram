// Written into <head> (src/lib/inlineScripts.ts), so a dark Telegram never flashes a light page.
// Our light colours stay as they are in a light theme. In a dark theme the page and the text take Telegram's own colours,
// but only if they can be read together with ours; otherwise the dark colours of main.css are used.
window.useTelegramTheme = (theme) => {
  const root = document.documentElement;
  // The theme comes with the address, so anybody can write it: only plain colours are let through.
  const colour = (name) => (/^#[0-9a-f]{6}$/i.test(theme?.[name]) ? theme[name] : undefined);
  const light = (hex) => {
    const [r, g, b] = [1, 3, 5].map((at) => {
      const part = parseInt(hex.slice(at, at + 2), 16) / 255;
      return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  // WCAG contrast. Each background has to carry the text.
  const readable = (text, ...backgrounds) =>
    backgrounds.every((background) => (light(text) + 0.05) / (light(background) + 0.05) >= 4.5);

  for (const name of ["--page", "--surface", "--ink", "--muted"]) root.style.removeProperty(name);
  const background = colour("bg_color");
  const dark = background !== undefined && light(background) < 0.18;
  root.toggleAttribute("data-dark", dark);
  if (!dark) return;

  const page = colour("secondary_bg_color") ?? background;
  const surface = colour("section_bg_color") ?? background;
  const ink = colour("text_color");
  const muted = colour("subtitle_text_color") ?? colour("hint_color");
  // #7cc9ad is --accent of the dark colours in main.css.
  if (!ink || !readable(ink, page, surface) || !readable("#7cc9ad", page, surface)) return;
  root.style.setProperty("--page", page);
  root.style.setProperty("--surface", surface);
  root.style.setProperty("--ink", ink);
  // Without a readable grey of its own the theme keeps ours, unless that one is too dark here.
  root.style.setProperty("--muted", muted && readable(muted, page, surface) ? muted : readable("#a9b4af", page, surface) ? "#a9b4af" : ink);
};

(() => {
  // Telegram adds its data to the first address only.
  const sent = new URLSearchParams(location.hash.slice(1));
  let theme = null;
  try {
    // Where Telegram's own script keeps them for the next pages. That script arrives later; a quick tap must not lose them.
    if (sent.has("tgWebAppVersion")) sessionStorage.setItem("__telegram__initParams", JSON.stringify(Object.fromEntries(sent)));
    const kept = JSON.parse(sessionStorage.getItem("__telegram__initParams"))?.tgWebAppThemeParams ?? null;
    theme = JSON.parse(sent.get("tgWebAppThemeParams") ?? sessionStorage.getItem("__telegram__themeParams") ?? kept);
  } catch {
    // A broken address or a closed storage: the ordinary colours.
  }
  window.useTelegramTheme(theme);
})();
