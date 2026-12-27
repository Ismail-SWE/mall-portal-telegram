// The journey that is remembered on this phone, for journey.js and for the button "add to the journey" of a coupon.
export const KEY = "journey";
// A journey of yesterday is of no use.
const HALF_DAY = 12 * 60 * 60 * 1000;

// Only on this phone, never sent anywhere. The storage can be closed (private windows): then there is simply nothing to continue.
export function saved(now = Date.now(), key = KEY) {
  try {
    const { query, at } = JSON.parse(localStorage.getItem(key));
    return typeof query === "string" && now - at < HALF_DAY ? query : null;
  } catch {
    return null;
  }
}

// The remembered journey with one more store. Without one, a new journey of this store alone. The new store stands first: if there are
// too many, the page leaves out the last one and says so (journeyController.ts). The way through them is planned there, whatever their order.
export function journeyWith(slug, query = saved()) {
  const old = new URLSearchParams(query ?? "");
  // Also when it was visited before: the coupon is a reason to go there again.
  const others = (name) => (old.get(name) ?? "").split(",").filter((item) => item && item !== slug);
  // The floor on the screen and an open form belong to the old page.
  const done = others("done").join(",");
  const from = old.get("from");
  return `?stores=${[slug, ...others("stores")].join(",")}${done && `&done=${done}`}${from ? `&from=${from}` : ""}`;
}
