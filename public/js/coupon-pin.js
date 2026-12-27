// The four digits beside the code. The server makes the same ones (src/lib/couponCode.ts); tests/unit/couponPin.test.js compares them.
export const STEP_MS = 30_000;

export async function pinAt(key, moment) {
  const bytes = Uint8Array.from(key.match(/../g), (pair) => parseInt(pair, 16));
  const secret = await crypto.subtle.importKey("raw", bytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const hash = await crypto.subtle.sign("HMAC", secret, new TextEncoder().encode(String(Math.floor(moment / STEP_MS))));
  return String(new DataView(hash).getUint32(0) % 10_000).padStart(4, "0");
}
