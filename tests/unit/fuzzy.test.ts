import { describe, expect, it } from "vitest";
import { mistakes, mostMistakes, nearest } from "../../src/lib/fuzzy.js";

describe("mistakes", () => {
  it.each([
    ["nike", "nike", 0],
    ["guci", "gucci", 1],
    ["pradaa", "prada", 1],
    ["nkie", "nike", 1],
    ["krasovka", "krossovka", 2],
    ["", "ab", 2],
  ])("%s and %s: %i", (a, b, count) => {
    expect(mistakes(a, b, 3)).toBe(count);
    expect(mistakes(b, a, 3)).toBe(count);
  });

  it("stops counting above the limit", () => {
    expect(mistakes("starbucks", "nike", 2)).toBe(3);
    expect(mistakes("kitob", "krema", 1)).toBe(2);
  });
});

describe("nearest", () => {
  it("allows no mistake in 3 letters, one from 4, two from 7", () => {
    expect([3, 4, 6, 7, 20].map(mostMistakes)).toEqual([0, 1, 1, 2, 2]);
    expect(nearest("nik", ["nike"])).toBeNull();
    expect(nearest("adidddas", ["adidas"])).toMatchObject({ word: "adidas" });
  });

  it("is sure only from 6 letters", () => {
    expect(nearest("parda", ["prada"])).toEqual({ word: "prada", sure: false });
    expect(nearest("pradaa", ["prada"])).toEqual({ word: "prada", sure: true });
  });

  it("takes the word with the fewest mistakes, wherever it stands in the list", () => {
    expect(nearest("botinki", ["botinkalar", "botinka"])!.word).toBe("botinka");
    expect(nearest("botinki", ["botinka", "botinkalar"])!.word).toBe("botinka");
  });

  it("does not change the first letter of a word of 4 letters", () => {
    expect(nearest("mike", ["nike"])).toBeNull();
    expect(nearest("zara", ["mara"])).toBeNull();
  });
});
