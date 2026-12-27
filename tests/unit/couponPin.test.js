// @vitest-environment node
import { expect, it } from "vitest";
import { pinAt } from "../../public/js/coupon-pin.js";
import { newKey, pinAt as serverPin } from "../../src/lib/couponCode.js";

it("the phone and the server make the same digits", async () => {
  expect(await pinAt("000102030405060708090a0b0c0d0e0f10111213", 1_800_000_000_000)).toBe("0948");
  for (let i = 0; i < 200; i++) {
    const [key, moment] = [newKey(), 1_700_000_000_000 + i * 12_345_678];
    expect(await pinAt(key, moment)).toBe(serverPin(key, moment));
  }
});
