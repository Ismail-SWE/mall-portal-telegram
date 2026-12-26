import { expect, it } from "vitest";
import { lineChart, scale } from "../../src/lib/lineChart.js";

const draw = (now: (number | null)[], more: object = {}) =>
  lineChart({ now: now.map((count) => ({ count })), before: null, width: 340, height: 220, names: 4, labels: now.map((_, index) => `day ${index}`), unfinished: false, ...more });

it("the grid has whole, round numbers and the highest day fits", () => {
  expect(scale(0)).toEqual({ top: 1, step: 1 });
  expect(scale(3)).toEqual({ top: 3, step: 1 });
  expect(scale(214)).toEqual({ top: 300, step: 100 });
  for (let highest = 0; highest < 3000; highest += 7) {
    const { top, step } = scale(highest);
    expect(top).toBeGreaterThanOrEqual(highest);
    expect(Number.isInteger(top / step) && top / step <= 5).toBe(true);
  }
});

it("days before the counting began are left out, not drawn as zero", () => {
  const { line, area, end } = draw([null, null, 5, 0]);
  expect(line.split("L")).toHaveLength(2);
  expect(area).not.toContain("NaN");
  expect(end).toMatchObject({ count: 0 });
  // One day makes no line, and an empty chart breaks nothing.
  expect(draw([null, 4])).toMatchObject({ line: "", area: "", end: { count: 4 } });
  expect(draw([null, null])).toMatchObject({ line: "", end: undefined });
});

it("the way to an unfinished day is dotted; its name always stands under the chart", () => {
  const { line, dotted, names } = draw([1, 2, 3, 4, 5, 6, 7], { unfinished: true });
  expect(line.split("L")).toHaveLength(6);
  expect(dotted.split("L")).toHaveLength(2);
  expect(names.map(({ text }) => text)).toEqual(["day 0", "day 2", "day 4", "day 6"]);
});
