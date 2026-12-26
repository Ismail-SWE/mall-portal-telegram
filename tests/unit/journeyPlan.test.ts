import { describe, expect, it } from "vitest";
import uz from "../../src/i18n/uz.json" with { type: "json" };
import { type FloorKey, floorPlan, floorRooms, roomSpots, type Shape, starts } from "../../src/lib/floorPlan.js";
import { MAX_STOPS, planJourney, roomPlace, type Stop, wayBetween } from "../../src/lib/journeyPlan.js";
import { mapZones } from "../fixtures/map-zones.js";

const shapes: Shape[] = ["wide", "phone"];
const stop = (slug: string): Stop => ({ slug, floor: `floor-${mapZones[slug]![0]}` as FloorKey, zoneId: mapZones[slug]![1] });
const stops = (...slugs: string[]) => slugs.map(stop);
const names = (list: Stop[]) => list.map(({ slug }) => slug);
const everyone = Object.keys(mapZones);

function orders<T>(items: T[]): T[][] {
  return items.length < 2 ? [items] : items.flatMap((item) => orders(items.filter((other) => other !== item)).map((rest) => [item, ...rest]));
}

describe("a journey on one floor", () => {
  it("puts the stores into the shortest order from the chosen entrance", () => {
    expect(names(planJourney(stops("lego", "gucci", "prada"), 0).order)).toEqual(["gucci", "prada", "lego"]);
    // The same stores in any order of choosing give the same way.
    for (const list of orders(["gucci", "prada", "lego"])) expect(planJourney(stops(...list), 0).length).toBe(planJourney(stops("gucci", "prada", "lego"), 0).length);
  });

  it("is never longer than any other order", () => {
    const chosen = stops("gucci", "dior", "prada", "ecco", "loccitane");
    const long = (list: Stop[]) => {
      let at = "entrance-1";
      return list.reduce((sum, { zoneId }) => {
        const step = shapes.reduce((both, shape) => both + wayBetween("floor-1", at, zoneId, shape).length, 0);
        at = zoneId;
        return sum + step;
      }, 0);
    };
    expect(planJourney(chosen, 1).length).toBe(Math.min(...orders(chosen).map(long)));
  });

  it("begins at the entrance and goes on from store to store without a gap", () => {
    for (const shape of shapes) {
      for (const from of [0, 1] as const) {
        const { order, hall, legs } = planJourney(stops("gucci", "prada", "lego"), from);
        expect(hall).toBeNull();
        const pins = floorPlan("floor-1", shape);
        let at = starts[shape]["floor-1"][from];
        for (const [index, leg] of legs[shape].entries()) {
          expect(leg.to).toBe(order[index]!.slug);
          expect(leg.points[0]).toEqual(at);
          at = pins.find(({ zoneId }) => zoneId === order[index]!.zoneId)!.pin;
          expect(leg.points.at(-1)).toEqual(at);
        }
      }
    }
  });
});

describe("a journey on two floors", () => {
  it("finishes the ground floor, changes once at the better escalators and goes on upstairs", () => {
    const { order, hall, legs } = planJourney(stops("nike", "gucci", "godiva", "lego"), 0);
    expect(order.map(({ floor }) => floor)).toEqual(["floor-1", "floor-1", "floor-2", "floor-2"]);
    expect(hall).not.toBeNull();
    for (const shape of shapes) {
      const change = legs[shape].findIndex(({ floor }) => floor === "floor-2");
      const place = starts[shape]["floor-2"][hall!];
      expect(legs[shape][change - 1]!.points.at(-1)).toEqual(place);
      expect(legs[shape][change]!.points[0]).toEqual(place);
      // Both pieces belong to the first store upstairs.
      expect([legs[shape][change - 1]!.to, legs[shape][change]!.to]).toEqual([order[2]!.slug, order[2]!.slug]);
    }
  });

  it("leads to the escalators at once when every store is upstairs", () => {
    const { legs } = planJourney(stops("safia"), 1);
    expect(legs.wide.map(({ floor }) => floor)).toEqual(["floor-1", "floor-2"]);
  });
});

describe("walls", () => {
  it("no way between any two places goes through a store or a room", () => {
    for (const shape of shapes) {
      for (const floor of ["floor-1", "floor-2"] as const) {
        const boxes = [...floorPlan(floor, shape), ...floorRooms(floor, uz.map.rooms, shape)];
        const places = [...floorPlan(floor, shape).map(({ zoneId }) => zoneId), ...roomSpots(floor, shape).map(({ id }) => roomPlace(floor, id)), "hall-0", "hall-1", ...(floor === "floor-1" ? ["entrance-0", "entrance-1"] : [])];
        const pins = new Map([
          ...floorPlan(floor, shape).map(({ zoneId, pin }) => [zoneId, pin] as const),
          ...roomSpots(floor, shape).map(({ id, pin }) => [roomPlace(floor, id), pin] as const),
          ...([0, 1] as const).flatMap((side) => [[`hall-${side}`, starts[shape]["floor-2"][side]], [`entrance-${side}`, starts[shape]["floor-1"][side]]] as const),
        ]);
        for (const from of places) {
          for (const to of places) {
            const { points } = wayBetween(floor, from, to, shape);
            const names = `${shape} ${floor}: ${from} to ${to}`;
            // The way ends at the pins of both places.
            expect([points[0], points.at(-1)], names).toEqual([pins.get(from), pins.get(to)]);
            for (const [index, b] of points.slice(1).entries()) {
              const a = points[index]!;
              // The pin of a place outside stands on the place itself.
              const free = boxes.every(
                (box) => ("room" in box && box.side === "outside" && [from, to].includes(roomPlace(floor, box.id))) || Math.max(a.x, b.x) <= box.x || Math.min(a.x, b.x) >= box.x + box.width || Math.max(a.y, b.y) <= box.y || Math.min(a.y, b.y) >= box.y + box.height,
              );
              if (!free || (a.x !== b.x && a.y !== b.y)) expect.fail(names);
            }
          }
        }
      }
    }
  });
});

describe("a new plan on the way", () => {
  it("keeps the order of the rest when the next store was visited", () => {
    for (const list of [["gucci", "prada", "lego", "ecco"], ["nike", "gucci", "godiva", "lego", "safia"], ["dior", "geox", "pandora", "carters"]]) {
      const all = stops(...list);
      const { order } = planJourney(all, 0);
      for (let visited = 1; visited < order.length; visited++) {
        const left = all.filter((item) => !order.slice(0, visited).includes(item));
        expect(names(planJourney(left, order[visited - 1]!).order)).toEqual(names(order.slice(visited)));
      }
    }
  });

  it("begins at the store that was visited, also when it was not the next one", () => {
    const { legs, order } = planJourney(stops("gucci", "lego"), stop("prada"));
    expect(legs.wide[0]!.points[0]).toEqual(floorPlan("floor-1").find(({ zoneId }) => zoneId === "z-1-08")!.pin);
    expect(order).toHaveLength(2);
  });

  it("comes down again for the stores left on the ground floor", () => {
    const { order, legs } = planJourney(stops("gucci", "safia"), stop("nike"));
    expect(names(order)).toEqual(["safia", "gucci"]);
    expect(legs.phone.map(({ floor }) => floor)).toEqual(["floor-2", "floor-2", "floor-1"]);
  });

  it("nothing left: an empty plan", () => {
    expect(planJourney([], 0)).toMatchObject({ order: [], hall: null, length: 0, legs: { wide: [], phone: [] } });
  });
});

it("the largest journey on one floor is worked out quickly enough for a page", () => {
  const most = stops(...everyone.filter((slug) => mapZones[slug]![0] === 1).slice(0, MAX_STOPS));
  planJourney(most.slice(0, 2), 0);
  const before = performance.now();
  planJourney(most, 0);
  expect(performance.now() - before).toBeLessThan(1000);
});
