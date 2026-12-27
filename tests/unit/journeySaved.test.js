import { expect, it } from "vitest";
import { journeyWith, saved } from "../../public/js/journey-saved.js";

it("adds the store of a coupon to the journey and keeps what is visited", () => {
  expect(journeyWith("nike", "?stores=gucci,lego&done=gucci&from=2&floor=1&edit=1")).toBe("?stores=gucci,lego,nike&done=gucci&from=2");
  expect(journeyWith("lego", "?stores=gucci,lego&from=1")).toBe("?stores=gucci,lego&from=1");
  expect(journeyWith("nike", null)).toBe("?stores=nike");
});

it("has nothing to continue where the storage is closed", () => {
  expect(saved()).toBeNull();
});
