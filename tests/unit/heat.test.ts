import { describe, expect, it } from "vitest";
import { heatLevel, heatName } from "../../src/lib/heat.js";

describe("the colours of the heat map", () => {
  it("compares with the store that was chosen most", () => {
    expect([60, 42, 41, 30, 29, 15, 14, 1, 0].map((count) => heatLevel(count, 60))).toEqual([4, 4, 3, 3, 2, 2, 1, 1, 0]);
  });

  it("nothing was chosen: no store has a colour", () => expect(heatLevel(0, 0)).toBe(0));

  it("a long name gets smaller letters, and is cut only when it does not fit even then", () => {
    expect(heatName("Dior", 200)).toEqual({ size: 34, text: "Dior" });
    expect(heatName("Mothercare", 200).text).toBe("Mothercare");
    expect(heatName("Mothercare", 200).size).toBeLessThan(34);
    const cut = heatName("Bolalar kiyimlari dunyosi", 170);
    expect(cut.size).toBe(18);
    expect(cut.text).toMatch(/^Bolalar.*…$/);
    expect(cut.text.length * cut.size * 0.62).toBeLessThanOrEqual(170 - 24);
  });
});
