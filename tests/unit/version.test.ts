import { expect, it } from "vitest";
import { fresh } from "../../src/lib/version.js";

// Browsers keep our pictures for a day (vercel.json), so a new release must give them a new address.
it("adds the release to the addresses of our own pictures only", () => {
  expect(fresh("/img/stores/nike.webp")).toBe("/img/stores/nike.webp?v=dev");
  expect(fresh("/video/mall.mp4")).toBe("/video/mall.mp4?v=dev");
  expect(fresh("https://example.com/own.webp")).toBe("https://example.com/own.webp");
});
