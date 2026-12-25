import { describe, expect, it } from "vitest";
import { floors } from "../../scripts/seed-data.js";
import ru from "../../src/i18n/ru.json" with { type: "json" };
import uz from "../../src/i18n/uz.json" with { type: "json" };
import { readFileSync } from "node:fs";
import { floorPlan, floorRooms, PLAN, placeName } from "../../src/lib/floorPlan.js";

const keys = ["floor-1", "floor-2"] as const;
const plans = keys.map(floorPlan);

describe("floor plan", () => {
  it("draws exactly the places that the database has", () => {
    expect(plans.map((plan) => plan.map((place) => place.zoneId))).toEqual(
      floors.map((floor) => floor.zones.map((zone) => zone.zoneId)),
    );
  });

  it("keeps stores, rooms and pins inside the drawing, and none of them covers another", () => {
    for (const [floor, plan] of plans.entries()) {
      // The pin is about 60 wide and 85 high, with its tip at the bottom.
      const pins = plan.map(({ zoneId, pin }) => ({ name: `pin ${zoneId}`, x: pin.x - 30, y: pin.y - 85, width: 60, height: 85 }));
      const boxes = [...plan.map((place) => ({ ...place, name: place.zoneId })), ...floorRooms(keys[floor]!, uz.map.rooms)];
      for (const [index, a] of boxes.entries()) {
        expect(a.x >= 0 && a.y >= 0 && a.x + a.width <= PLAN.width && a.y + a.height <= PLAN.height, a.name).toBe(true);
        for (const b of [...boxes.slice(index + 1), ...pins]) {
          const apart = a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
          expect(apart, `${a.name} and ${b.name}`).toBe(true);
        }
      }
    }
  });

  it("makes places large enough for a finger on a 360 px phone", () => {
    const scale = 328 / PLAN.width;
    for (const place of plans[0]!) expect(Math.min(place.width, place.height) * scale).toBeGreaterThanOrEqual(44);
  });
});

describe("other rooms", () => {
  it("have a name that fits into the room in both languages, and an icon", () => {
    const icons = readFileSync("public/img/icons.svg", "utf8");
    for (const names of [uz.map.rooms, ru.map.rooms]) {
      for (const room of keys.flatMap((key) => floorRooms(key, names))) {
        expect(icons).toContain(`<symbol id="${room.room}"`);
        expect(room.lines.map((line) => line.text).join(" ")).toBe(names[room.room]);
        expect(room.size, room.name).toBeGreaterThanOrEqual(20);
        expect(room.lines.length * room.size * 1.1, room.name).toBeLessThan(room.height > 120 ? 80 : room.height);
      }
    }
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
