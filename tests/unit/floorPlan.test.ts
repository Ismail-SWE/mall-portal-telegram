import { describe, expect, it } from "vitest";
import { floors } from "../../scripts/seed-data.js";
import { floorPlan, PLAN, placeName } from "../../src/lib/floorPlan.js";

const plans = [floorPlan("floor-1"), floorPlan("floor-2")];

describe("floor plan", () => {
  it("draws exactly the places that the database has", () => {
    expect(plans.map((plan) => plan.map((place) => place.zoneId))).toEqual(
      floors.map((floor) => floor.zones.map((zone) => zone.zoneId)),
    );
  });

  it("keeps every place inside the drawing, and no two places overlap", () => {
    for (const plan of plans) {
      for (const [index, a] of plan.entries()) {
        expect(a.x >= 0 && a.y >= 0 && a.x + a.width <= PLAN.width && a.y + a.height <= PLAN.height, a.zoneId).toBe(true);
        for (const b of plan.slice(index + 1)) {
          const apart = a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
          expect(apart, `${a.zoneId} and ${b.zoneId}`).toBe(true);
        }
      }
    }
  });

  it("makes places large enough for a finger on a 360 px phone", () => {
    const scale = 328 / PLAN.width;
    for (const place of plans[0]!) expect(Math.min(place.width, place.height) * scale).toBeGreaterThanOrEqual(44);
  });
});

describe("name of a place", () => {
  it("keeps a name on one line if it fits, otherwise one word a line, three lines at most", () => {
    expect(placeName("Tom Ford", 300).lines.map((line) => line.text)).toEqual(["Tom Ford"]);
    expect(placeName("Yves Rocher", 215).lines.map((line) => line.text)).toEqual(["Yves", "Rocher"]);
    expect(placeName("A very long name", 215).lines.map((line) => line.text)).toEqual(["A", "very", "long name"]);
  });

  it("makes a long word smaller, but never too small to read", () => {
    expect(placeName("Nike", 240).size).toBe(34);
    expect(placeName("Mothercare Kids", 160).size).toBeLessThan(34);
    expect(placeName("x".repeat(80), 215).size).toBe(18);
  });
});
