import { describe, expect, it } from "vitest";
import { messages } from "../../src/i18n/index.js";
import { floorPlan, floorRooms, type FloorKey, type Point, type Shape } from "../../src/lib/floorPlan.js";
import { isOnPlan, planJourney, type Stop, wayBetween } from "../../src/lib/journeyPlan.js";
import { findPoint, navPoints } from "../../src/lib/navPoints.js";

const shapes: Shape[] = ["wide", "phone"];
const zones = (floor: FloorKey) => floorPlan(floor).map(({ zoneId }): Stop => ({ slug: zoneId, floor, zoneId }));
const at = ({ id, floor }: { id: string; floor: FloorKey }): Stop => ({ slug: "", floor, zoneId: id });
const long = (floor: FloorKey, from: string, to: string) => shapes.reduce((sum, shape) => sum + wayBetween(floor, from, to, shape).length, 0);

function orders<T>(items: T[]): T[][] {
  return items.length < 2 ? [items] : items.flatMap((item) => orders(items.filter((other) => other !== item)).map((rest) => [item, ...rest]));
}

it("eight codes with their own ids, places and names in both languages", () => {
  // These ids are printed on the walls: an old one may never lead to another place.
  expect(navPoints.map(({ id, floor, spot }) => [id, floor, spot.wide.x, spot.wide.y, spot.phone.x, spot.phone.y])).toEqual([
    ["1-01", "floor-1", 490, 1110, 270, 1335],
    ["1-02", "floor-1", 1510, 1110, 730, 1335],
    ["1-03", "floor-1", 490, 820, 270, 670],
    ["1-04", "floor-1", 1510, 820, 730, 670],
    ["1-05", "floor-1", 1000, 285, 622, 218],
    ["2-01", "floor-2", 490, 820, 270, 670],
    ["2-02", "floor-2", 1510, 820, 730, 670],
    ["2-03", "floor-2", 1000, 285, 622, 218],
  ]);
  for (const lang of ["uz", "ru"] as const) expect(Object.keys(messages[lang].qr.points)).toEqual(navPoints.map(({ id }) => id));
  for (const point of navPoints) expect(isOnPlan(at(point))).toBe(true);
  expect(findPoint("9-99")).toBeUndefined();
});

it("the ways from a code begin at it, end at the store and go through no wall", () => {
  let ways = 0;
  for (const shape of shapes) {
    for (const { id, floor, spot } of navPoints) {
      const boxes = [...floorPlan(floor, shape), ...floorRooms(floor, messages.uz.map.rooms, shape)];
      const crosses = (a: Point, b: Point) =>
        boxes.some((box) => Math.max(a.x, b.x) > box.x && Math.min(a.x, b.x) < box.x + box.width && Math.max(a.y, b.y) > box.y && Math.min(a.y, b.y) < box.y + box.height);
      const targets = [...floorPlan(floor, shape).map(({ zoneId, pin }) => [zoneId, pin] as const), ...navPoints.filter((other) => other.floor === floor).map((other) => [other.id, other.spot[shape]] as const)];
      for (const [name, pin] of targets) {
        const { points } = wayBetween(floor, id, name, shape);
        expect([points[0], points.at(-1)], `${shape} ${id} ${name}`).toEqual([spot[shape], pin]);
        for (const [index, b] of points.slice(1).entries()) {
          const a = points[index]!;
          if (crosses(a, b) || (a.x !== b.x && a.y !== b.y)) expect.fail(`${shape}: ${id} to ${name}`);
        }
        ways++;
      }
    }
  }
  expect(ways).toBe(2 * (5 * (14 + 5) + 3 * (14 + 3)));
});

it("leaves the ways without a code as they were, also where two are equally short", () => {
  expect(wayBetween("floor-1", "entrance-0", "z-1-08", "phone").points).toEqual([{ x: 270, y: 1335 }, { x: 270, y: 218 }, { x: 867.5, y: 218 }]);
});

describe("a journey from a code", () => {
  const other = (floor: FloorKey): FloorKey => (floor === "floor-1" ? "floor-2" : "floor-1");

  it("is the shortest of all orders and escalators, from each code and over both floors", () => {
    for (const [index, point] of navPoints.entries()) {
      for (const [near, far] of [[3, 0], [2, 2], [0, 3]] as const) {
        const pick = (floor: FloorKey, count: number) => zones(floor).filter((_, place) => (place * 5 + index) % 14 < count);
        const [here, there] = [pick(point.floor, near), pick(other(point.floor), far)];
        const lengths = orders(here).flatMap((first) =>
          (there.length ? orders(there) : [[]]).flatMap((second) =>
            (there.length ? ["hall-0", "hall-1"] : [""]).map((hall) => {
              let [sum, now] = [0, point.id];
              for (const { zoneId } of first) [sum, now] = [sum + long(point.floor, now, zoneId), zoneId];
              if (hall) [sum, now] = [sum + long(point.floor, now, hall), hall];
              for (const { zoneId } of second) [sum, now] = [sum + long(other(point.floor), now, zoneId), zoneId];
              return sum;
            }),
          ),
        );
        const { length, order, hall } = planJourney([...there, ...here], at(point));
        expect(length, point.id).toBe(Math.min(...lengths));
        expect(order).toHaveLength(near + far);
        expect(hall === null, point.id).toBe(far === 0);
      }
    }
  });

  it("goes down from upstairs, and changes the floor at once when the code hangs at the escalators", () => {
    const down = planJourney(zones("floor-1").slice(0, 1), at(findPoint("2-03")!));
    expect(down.legs.phone.map(({ floor }) => floor)).toEqual(["floor-2", "floor-1"]);
    const here = planJourney(zones("floor-2").slice(2, 3), at(findPoint("1-03")!));
    expect(here.hall).toBe(0);
    expect(here.legs.wide[0]!.points).toHaveLength(1);
  });
});
