import { expect, it } from "vitest";
import { journeyWith, saved } from "../../public/js/journey-saved.js";

it("adds the store of a coupon to the journey and keeps what is visited", () => {
  expect(journeyWith("nike", "?stores=gucci,lego&done=gucci&from=2&floor=1&edit=1")).toBe("?stores=nike,gucci,lego&done=gucci&from=2");
  expect(journeyWith("lego", "?stores=gucci,lego&done=lego&from=1")).toBe("?stores=lego,gucci&from=1");
  // The page takes the first 8 and says so: the store of the coupon has to be among them.
  expect(journeyWith("nike", "?stores=a,b,c,d,e,f,g,h")).toMatch(/^\?stores=nike,a,/);
  expect(journeyWith("nike", null)).toBe("?stores=nike");
});

it("has nothing to continue where the storage is closed", () => {
  expect(saved()).toBeNull();
});
