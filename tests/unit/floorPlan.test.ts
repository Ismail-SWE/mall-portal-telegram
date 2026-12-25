import { describe, expect, it } from "vitest";
import { floors } from "../../scripts/seed-data.js";
import ru from "../../src/i18n/ru.json" with { type: "json" };
import uz from "../../src/i18n/uz.json" with { type: "json" };
import { readFileSync } from "node:fs";
import { blocks, floorPlan, floorRooms, nearest, PHONE_WIDTH, PLAN, placeName, route, starts } from "../../src/lib/floorPlan.js";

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
      // Outside it stands on its own place.
      const targets = [...plan.map(({ zoneId, pin }) => ({ name: zoneId, pin })), ...floorRooms(keys[floor]!, uz.map.rooms)];
      const pins = targets.map(({ name, pin }) => ({ name: `pin ${name}`, x: pin.x - 30, y: pin.y - 85, width: 60, height: 85 }));
      const boxes = [...plan.map((place) => ({ ...place, name: place.zoneId })), ...floorRooms(keys[floor]!, uz.map.rooms)];
      for (const [index, a] of boxes.entries()) {
        expect(a.x >= 0 && a.y >= 0 && a.x + a.width <= PLAN.width && a.y + a.height <= PLAN.height, a.name).toBe(true);
        for (const b of [...boxes.slice(index + 1), ...pins.filter((pin) => pin.name !== `pin ${a.name}`)]) {
          const apart = a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
          expect(apart, `${a.name} and ${b.name}`).toBe(true);
        }
      }
    }
  });

  it("leads to every place through the passages, never through a store or a room", () => {
    for (const [floor, plan] of plans.entries()) {
      const key = keys[floor]!;
      // No two places share a pin.
      const places = new Set<string>();
      const boxes = [...plan.map((place) => ({ ...place, name: place.zoneId })), ...floorRooms(key, uz.map.rooms)];
      for (const place of boxes) {
        const points = route(key, place);
        // From the other entrance too: it begins there and ends at the same pin.
        const other = route(key, place, nearest(place) === 0 ? 1 : 0);
        expect(new Set([points[0], other[0]])).toEqual(new Set(starts[key]));
        expect(other.at(-1)).toEqual(place.pin);
        expect(starts[key]).toContainEqual(points[0]);
        expect(points.at(-1)).toEqual(place.pin);
        expect(places.has(place.pin.x + " " + place.pin.y), place.name).toBe(false);
        places.add(place.pin.x + " " + place.pin.y);
        // A phone shows the middle of the way (map.js): both its ends and the whole store must be on the screen.
        const seen = PLAN.width / PHONE_WIDTH;
        const xs = points.map(({ x }) => x);
        const from = Math.min(Math.max((Math.min(...xs) + Math.max(...xs)) / 2 - seen / 2, 0), PLAN.width - seen);
        // The places outside are long; there the pin is enough.
        const edges = place.side === "outside" ? [] : [place.x, place.x + place.width];
        for (const x of [...xs, ...edges]) expect(x >= from && x <= from + seen, `way to ${place.name} on a phone`).toBe(true);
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

  it("makes places large enough for a finger on a 360 px phone", () => {
    expect(readFileSync("public/css/main.css", "utf8")).toContain(`width: ${PHONE_WIDTH * 100}%;`);
    const scale = (326 * PHONE_WIDTH) / PLAN.width;
    for (const place of plans[0]!) expect(Math.min(place.width, place.height) * scale).toBeGreaterThanOrEqual(44);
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

describe("walls", () => {
  it("every place inside the building has a door that opens to its own passage, where the pin stands", () => {
    for (const key of keys) {
      for (const place of [...floorPlan(key), ...floorRooms(key, uz.map.rooms)]) {
        const { name, side, door, pin } = { name: "", ...place };
        if (side === "outside") {
          expect(door, name).toBeUndefined();
          continue;
        }
        const [first, second] = [...door!.matchAll(/M([\d.]+),([\d.]+)/g)].map(([, x, y]) => ({ x: Number(x), y: Number(y) }));
        const middle = { x: (first!.x + second!.x) / 2, y: (first!.y + second!.y) / 2 };
        // The same wall as the pin, and nothing further away than the passage is wide.
        expect(Math.hypot(middle.x - pin.x, middle.y - pin.y), name).toBeLessThan(105);
      }
    }
  });

  it("the groups that throw the shadows cover exactly the rooms", () => {
    const area = (boxes: { width: number; height: number }[]) => boxes.reduce((sum, box) => sum + box.width * box.height, 0);
    for (const key of keys) {
      const inside = [...floorPlan(key), ...floorRooms(key, uz.map.rooms).filter((room) => room.side !== "outside")];
      expect(area(inside)).toBe(area(blocks));
      for (const place of inside) {
        expect(blocks.some((block) => place.x >= block.x && place.y >= block.y && place.x + place.width <= block.x + block.width && place.y + place.height <= block.y + block.height), JSON.stringify(place)).toBe(true);
      }
    }
  });
});
