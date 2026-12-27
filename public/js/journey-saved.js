// The journey that is remembered on this phone, for journey.js and for the button "add to the journey" of a coupon.
export const KEY = "journey";
// A journey of yesterday is of no use.
const HALF_DAY = 12 * 60 * 60 * 1000;

// Only on this phone, never sent anywhere. The storage can be closed (private windows): then there is simply nothing to continue.
export function saved(now = Date.now()) {
  try {
    const { query, at } = JSON.parse(localStorage.getItem(KEY));
    return typeof query === "string" && now - at < HALF_DAY ? query : null;
  } catch {
    return null;
  }
}

// The remembered journey with one more store. Without one, a new journey of this store alone.
export function journeyWith(slug, query = saved()) {
  const old = new URLSearchParams(query ?? "");
  const stores = (old.get("stores") ?? "").split(",").filter(Boolean);
  if (!stores.includes(slug)) stores.push(slug);
  // The floor on the screen and an open form belong to the old page.
  const kept = ["done", "from"].filter((name) => old.get(name)).map((name) => `&${name}=${old.get(name)}`);
  return `?stores=${stores.join(",")}${kept.join("")}`;
}
