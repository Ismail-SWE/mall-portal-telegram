import { describe, expect, it } from "vitest";
import { normalize, simplify } from "../../src/lib/normalize.js";

// Expected values are written by hand from ARCHITECTURE 5.1, never copied from the output.
describe("simplify", () => {
  it.each(["do'kon", "doʻkon", "doʼkon", "do‘kon", "do’kon", "do`kon", "DO'KON"])("%s has one spelling", (text) => {
    expect(simplify(text)).toBe("do'kon");
  });

  it("keeps the alphabet the text was written in", () => {
    expect(simplify("ДЎКОН")).toBe("дўкон");
    expect(simplify("Şarf")).toBe("şarf");
  });

  it("treats composed and decomposed letters as equal", () => {
    expect(simplify("s\u0327arf")).toBe("\u015Farf");
    expect(simplify("у\u0306")).toBe("\u045E");
  });
});

describe("normalize", () => {
  it.each([
    ["do'kon", "dokon"],
    ["doʻkon", "dokon"],
    ["do‘kon", "dokon"],
    ["dokon", "dokon"],
    ["дўкон", "dokon"],
    ["dökon", "dokon"],
    ["dõkon", "dokon"],
    ["sharf", "sharf"],
    ["şarf", "sharf"],
    ["шарф", "sharf"],
    ["çiroyli", "chiroyli"],
    ["чиройли", "chiroyli"],
    ["tog'", "tog"],
    ["toğ", "tog"],
    ["тоғ", "tog"],
    ["ŞARF", "sharf"],
    ["ДЎКОН", "dokon"],
    ["қуйи ҳаёт", "quyi hayot"],
    ["Café", "cafe"],
  ])("%s -> %s", (text, expected) => {
    expect(normalize(text)).toBe(expected);
    expect(normalize(text.normalize("NFD"))).toBe(expected);
  });

  it.each([
    ["Детский мир", "detskiy mir"],
    ["Ели мир ели", "yeli mir yeli"],
    ["поезд", "poyezd"],
    ["бел", "bel"],
    ["цирк", "sirk"],
    ["полиция", "politsiya"],
    ["щётка", "shyotka"],
    ["рыба", "riba"],
    ["обувь", "obuv"],
    ["1 этаж", "1 etaj"],
  ])("Russian and Cyrillic: %s -> %s", (text, expected) => {
    expect(normalize(text)).toBe(expected);
    expect(normalize(text.normalize("NFD"))).toBe(expected);
  });
});
