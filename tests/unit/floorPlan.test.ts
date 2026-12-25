import { describe, expect, it } from "vitest";
import { floors, stores } from "../../scripts/seed-data.js";
import ru from "../../src/i18n/ru.json" with { type: "json" };
import uz from "../../src/i18n/uz.json" with { type: "json" };
import { readFileSync } from "node:fs";
import { floorPlan, floorRooms, nearest, placeName, route, type Shape, sizes, starts } from "../../src/lib/floorPlan.js";

const keys = ["floor-1", "floor-2"] as const;
const shapes: Shape[] = ["wide", "phone"];
// Both floors, each drawn wide and high for a phone.
const plans = shapes.flatMap((shape) => keys.map((key) => ({ shape, key, plan: floorPlan(key, shape), rooms: floorRooms(key, uz.map.rooms, shape) })));

describe("floor plan", () => {
  it("draws exactly the places that the database has", () => {
    const zones = floors.map((floor) => floor.zones.map((zone) => zone.zoneId));
    expect(plans.map(({ plan }) => plan.map((place) => place.zoneId))).toEqual([...zones, ...zones]);
  });

  it("keeps stores, rooms and pins inside the drawing, and none of them covers another", () => {
    for (const { shape, plan, rooms } of plans) {
      // The pin is about 60 wide and 85 high, with its tip at the bottom.
      // Outside it stands on its own place.
      const targets = [...plan.map(({ zoneId, pin }) => ({ name: zoneId, pin })), ...rooms];
      const pins = targets.map(({ name, pin }) => ({ name: `pin ${name}`, x: pin.x - 30, y: pin.y - 85, width: 60, height: 85 }));
      const boxes = [...plan.map((place) => ({ ...place, name: place.zoneId })), ...rooms];
      for (const [index, a] of boxes.entries()) {
        expect(a.x >= 0 && a.y >= 0 && a.x + a.width <= sizes[shape].width && a.y + a.height <= sizes[shape].height, a.name).toBe(true);
        for (const b of [...boxes.slice(index + 1), ...pins.filter((pin) => pin.name !== `pin ${a.name}`)]) {
          const apart = a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
          expect(apart, `${a.name} and ${b.name}`).toBe(true);
        }
      }
    }
  });

  it("leads to every place through the passages, never through a store or a room", () => {
    for (const { shape, key, plan, rooms } of plans) {
      // No two places share a pin.
      const places = new Set<string>();
      const boxes = [...plan.map((place) => ({ ...place, name: place.zoneId })), ...rooms];
      for (const place of boxes) {
        const near = nearest(place, shape);
        const points = route(key, place, near, shape);
        // From the other entrance too: it begins there and ends at the same pin.
        const other = route(key, place, near === 0 ? 1 : 0, shape);
        expect(new Set([points[0], other[0]])).toEqual(new Set(starts[shape][key]));
        expect(other.at(-1)).toEqual(place.pin);
        expect(starts[shape][key]).toContainEqual(points[0]);
        expect(points.at(-1)).toEqual(place.pin);
        expect(places.has(place.pin.x + " " + place.pin.y), place.name).toBe(false);
        places.add(place.pin.x + " " + place.pin.y);
        const parts = [points, other].flatMap((line) => line.slice(1).map((b, index) => [line[index]!, b] as const));
        for (const [a, b] of parts) {
          expect(a.x === b.x || a.y === b.y, `${place.name}: a straight line`).toBe(true);
          for (const box of boxes) {
            // Outside the way ends on the place itself.
            if (box === place && box.side === "outside") continue;
            const apart =
              Math.max(a.x, b.x) <= box.x || Math.min(a.x, b.x) >= box.x + box.width || Math.max(a.y, b.y) <= box.y || Math.min(a.y, b.y) >= box.y + box.height;
            expect(apart, `way to ${place.name} and ${box.name}`).toBe(true);
          }
        }
      }
    }
  });

  it("shows the whole floor on a 360 px phone, with places that a finger can hit and names that can be read", () => {
    const scale = 326 / sizes.phone.width;
    expect(sizes.phone.height * scale).toBeLessThan(500);
    const names = stores.map((store) => store[1]);
    for (const { plan, rooms } of plans.slice(2)) {
      for (const place of [...plan, ...rooms]) {
        expect(place.width * scale).toBeGreaterThanOrEqual(44);
        expect((place.height + 10) * scale).toBeGreaterThanOrEqual(30);
      }
    }
    for (const name of names) expect(placeName(name, 210, 0).size * scale, name).toBeGreaterThanOrEqual(9);
  });

  it("has every place in the same half in both drawings, so the nearer entrance is the same", () => {
    for (const [index, { plan, rooms }] of plans.slice(0, 2).entries()) {
      const phone = plans[index + 2]!;
      const halves = (items: Parameters<typeof nearest>[0][], shape: Shape) => items.map((item) => nearest(item, shape));
      expect(halves([...phone.plan, ...phone.rooms], "phone")).toEqual(halves([...plan, ...rooms], "wide"));
    }
  });
});

describe("other rooms", () => {
  it("stand among the stores: every place with a store has a room right beside it", () => {
    for (const key of keys) {
      // Places 07 and 14 are free.
      for (const place of floorPlan(key).filter(({ zoneId }) => !/-(07|14)$/.test(zoneId))) {
        const near = floorRooms(key, uz.map.rooms).some(
          (room) =>
            room.x <= place.x + place.width + 25 && place.x <= room.x + room.width + 25 && room.y <= place.y + place.height + 25 && place.y <= room.y + room.height + 25,
        );
        expect(near, place.zoneId).toBe(true);
      }
    }
  });

  it("have a name that fits into the room in both languages, and an icon", () => {
    const icons = readFileSync("public/img/icons.svg", "utf8");
    for (const names of [uz.map.rooms, ru.map.rooms]) {
      for (const room of keys.flatMap((key) => floorRooms(key, names))) {
        expect(icons).toContain(`<symbol id="${room.room}"`);
        expect(room.lines.map((line) => line.text).join(" ")).toBe(names[room.room]);
        expect(room.size, room.name).toBeGreaterThanOrEqual(20);
        expect(room.lines.length * room.size * 1.1, room.name).toBeLessThan(room.height);
        // The letters of the first line stay under an icon that is above them.
        const [first] = room.lines;
        if (room.anchor === "middle") expect(first!.y - room.size * 0.75, room.name).toBeGreaterThanOrEqual(room.icon.y + room.icon.size);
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
