import { expect, it } from "vitest";
import { addressKey } from "../../src/lib/addressKey.js";

it("does not contain the address and separates visitors", () => {
  expect(addressKey("203.0.113.7")).not.toContain("203");
  expect(addressKey("203.0.113.7")).not.toBe(addressKey("203.0.113.8"));
  expect(addressKey("::ffff:203.0.113.7")).toBe(addressKey("203.0.113.7"));
});

it("counts one IPv6 /64 network as one visitor", () => {
  expect(addressKey("2001:db8::1")).toBe(addressKey("2001:db8:0:0:ffff:1:2:3"));
  expect(addressKey("2001:0DB8::1")).toBe(addressKey("2001:db8::2"));
  expect(addressKey("2001:db8:0:1::1")).not.toBe(addressKey("2001:db8::1"));
});
