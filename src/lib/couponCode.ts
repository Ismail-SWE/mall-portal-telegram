import { createHmac, randomBytes, randomInt } from "node:crypto";
import { sameText } from "./sameText.js";

// Digits and letters without I, L, O and U: they are taken for 1, 0 and V when somebody reads the code aloud.
const SIGNS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const CODE = 8;
const PIN = 4;

// The digits change every 30 seconds. public/js/coupons.js computes the same ones on the customer's phone.
export const STEP_MS = 30_000;

export const newCode = () => Array.from({ length: CODE }, () => SIGNS[randomInt(SIGNS.length)]).join("");
export const newKey = () => randomBytes(20).toString("hex");

export function pinAt(key: string, moment: number): string {
  const hash = createHmac("sha256", Buffer.from(key, "hex")).update(String(Math.floor(moment / STEP_MS))).digest();
  return String(hash.readUInt32BE(0) % 10 ** PIN).padStart(PIN, "0");
}

// The present digits, the ones before (somebody was just reading them) and the next ones (the phone's clock runs a little ahead).
// So a picture of the coupon stops working after a minute at the latest.
export const isLivePin = (key: string, pin: string, now: number) =>
  // All three are always compared, so the time of the answer says nothing.
  [0, -1, 1].map((step) => sameText(pinAt(key, now + step * STEP_MS), pin)).includes(true);

// "7k4q 9xhd 4821" as a person types it, or as the QR has it. Null when it cannot be a code.
export function readCode(typed: string): { code: string; pin: string } | null {
  const signs = typed.toUpperCase().replace(/[\s.-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  const match = new RegExp(`^([${SIGNS}]{${CODE}})(\\d{${PIN}})$`).exec(signs);
  return match && { code: match[1]!, pin: match[2]! };
}

// "7K4Q 9XHD"
export const showCode = (code: string) => code.replace(/(.{4})(?=.)/g, "$1 ");
