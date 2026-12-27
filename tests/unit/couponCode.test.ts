import { expect, it } from "vitest";
import { isLivePin, newCode, newKey, pinAt, readCode, showCode, STEP_MS } from "../../src/lib/couponCode.js";

it("makes codes that can be read aloud and typed back", () => {
  for (let i = 0; i < 200; i++) {
    const code = newCode();
    expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{8}$/);
    expect(readCode(`${showCode(code)} 0042`)).toEqual({ code, pin: "0042" });
  }
});

it("forgives small letters, other separators and the letters that look like digits", () => {
  expect(readCode(" 7k4q-9xhd.4821 ")).toEqual({ code: "7K4Q9XHD", pin: "4821" });
  expect(readCode("OIL4 9XHD 48O1")).toEqual({ code: "01149XHD", pin: "4801" });
});

it.each(["", "7K4Q9XHD", "7K4Q9XHD48", "7K4Q9XHD48211", "7K4Q9XHU4821", "7K4Q9XHD48A1", "{$ne:1}"])("refuses %j", (typed) => expect(readCode(typed)).toBeNull());

it("changes the digits every 30 seconds, and a picture of them works for a minute at most", () => {
  const key = newKey();
  const start = Math.floor(Date.now() / STEP_MS) * STEP_MS;
  const pin = pinAt(key, start);
  expect(pin).toMatch(/^\d{4}$/);
  expect(pinAt(key, start + STEP_MS - 1)).toBe(pin);
  expect(isLivePin(key, pin, start + 2 * STEP_MS - 1)).toBe(true);
  // Two of 10,000 numbers may be equal by chance, so several later moments are asked.
  const later = [2, 3, 4, 5, 6].map((step) => isLivePin(key, pin, start + step * STEP_MS));
  expect(later.filter(Boolean).length).toBeLessThanOrEqual(1);
});

it("gives the same digits as the page of the customer (public/js/coupons.js)", () => {
  expect(pinAt("000102030405060708090a0b0c0d0e0f10111213", 1_800_000_000_000)).toMatchInlineSnapshot(`"0948"`);
});
