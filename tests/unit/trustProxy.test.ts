import { afterEach, expect, it } from "vitest";
import { createApp } from "../../src/app.js";

// Login rate limits (Stage 4) count by address, so it must not be forgeable.
afterEach(() => {
  delete process.env.VERCEL;
});

it("trusts exactly one proxy on Vercel", () => {
  process.env.VERCEL = "1";
  expect(createApp().get("trust proxy")).toBe(1);
});

it("trusts no forwarded address elsewhere", () => {
  delete process.env.VERCEL;
  expect(createApp().get("trust proxy")).toBe(false);
});
