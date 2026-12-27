import { type FloorKey, floorPlan, passages, type Point, roomSpots, type Shape, starts, streets } from "./floorPlan.js";
import { navPoints } from "./navPoints.js";

// Shopping Journey: the shortest way through several stores. floorPlan.ts knows the way to one place; here the same passages
// become a net of points, so that a way can also begin at a store and go on to another floor.

// Every order of the stores is tried; with more of them that would take too long, and nobody visits so many in one go.
export const MAX_STOPS = 8;

export type Stop = { slug: string; floor: FloorKey; zoneId: string };
// A piece of the way on one floor. "to" is the store that it leads to, also when it ends at the escalators before that store.
export type Leg = { to: string; floor: FloorKey; points: Point[] };
export type Journey = {
  // The stores still to visit, in the best order.
  order: Stop[];
  // Where the visitor changes the floor: the left (0) or the right (1) escalators and lift. null = they stay on one floor.
  hall: 0 | 1 | null;
  legs: Record<Shape, Leg[]>;
  length: number;
};

const shapes: Shape[] = ["wide", "phone"];
const GROUND: FloorKey = "floor-1";
const entrance = (side: 0 | 1) => `entrance-${side}`;
const hall = (side: 0 | 1) => `hall-${side}`;
const key = ({ x, y }: Point) => `${x} ${y}`;
const nearestTo = (lines: readonly number[], value: number) =>
  lines.reduce((best, line) => (Math.abs(line - value) < Math.abs(best - value) ? line : best));

// The name of a service room in the net and in the address of the map: "r-1-bank". Zones have such names already: "z-1-03".
export const roomPlace = (floor: FloorKey, id: string) => `r-${floor.slice("floor-".length)}-${id}`;
// The number of the floor in the name of a place: "1-03", "z-1-03", "r-1-bank".
export const floorNumber = (place: string) => /\d/.exec(place)?.[0];
const isRoom = (place: string) => place.startsWith("r-");

// The net of one floor: the named places (zones, entrances, escalators, QR codes) and which points are joined by a straight walk.
// The service rooms only join a net of their own: more points would change some ways of the journey for others of the same length.
function buildNet(floor: FloorKey, shape: Shape, withRooms: boolean) {
  const { along, across } = passages[shape];
  const joined = new Map<string, { to: Point; length: number }[]>();
  const join = (a: Point, b: Point) => {
    const length = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    if (length === 0) return;
    for (const [from, to] of [[a, b], [b, a]] as const) joined.set(key(from), [...(joined.get(key(from)) ?? []), { to, length }]);
  };

  // On each passage: its crossings, and the points where a place stands beside it.
  const down = new Map(along.map((x) => [x, across.map((y) => ({ x, y }))]));
  const over = new Map(across.map((y) => [y, along.map((x) => ({ x, y }))]));
  const places = new Map<string, Point>();
  // From the place straight to its passage.
  const addTo = (passage: "down" | "over", name: string, place: Point) => {
    places.set(name, place);
    const line = passage === "down" ? nearestTo(along, place.x) : nearestTo(across, place.y);
    const door = passage === "down" ? { x: line, y: place.y } : { x: place.x, y: line };
    (passage === "down" ? down : over).get(line)!.push(door);
    join(place, door);
  };

  const rooms = withRooms ? roomSpots(floor, shape) : [];
  const inside = [...floorPlan(floor, shape), ...rooms.filter(({ side }) => side !== "outside").map(({ id, ...room }) => ({ ...room, zoneId: roomPlace(floor, id) }))];
  for (const { zoneId, side, pin } of inside) {
    addTo(side === "left" || side === "right" || side === "middle" ? "down" : "over", zoneId, pin);
  }
  for (const side of [0, 1] as const) {
    // On a phone the escalators and the entrances stand on the two passages that go up; on the wide drawing under the lowest one across.
    const passage = shape === "phone" ? "down" : "over";
    addTo(passage, hall(side), starts[shape]["floor-2"][side]);
    if (floor === GROUND) addTo(passage, entrance(side), starts[shape][GROUND][side]);
  }
  for (const { id, floor: on, spot } of navPoints) {
    if (on !== floor) continue;
    // Most codes hang at an entrance or at the escalators: only another name for a point that is there already.
    if ([...places.values()].some((place) => key(place) === key(spot[shape]))) places.set(id, spot[shape]);
    else addTo("over", id, spot[shape]);
  }

  // What is outside stands along the street, and only the two doors lead there.
  if (withRooms) {
    const street = streets[shape];
    const outside = rooms.filter(({ side }) => side === "outside");
    for (const { id, pin } of outside) {
      places.set(roomPlace(floor, id), pin);
      join(pin, { x: pin.x, y: street });
    }
    const doors = starts[shape][floor].map(({ x, y }) => ({ x, y: floor === GROUND ? y : Math.max(...across) }));
    for (const door of doors) join(door, { x: door.x, y: street });
    const corners = [...doors, ...outside.map(({ pin }) => pin)].map(({ x }) => ({ x, y: street })).sort((a, b) => a.x - b.x);
    corners.slice(1).forEach((point, index) => join(corners[index]!, point));
  }

  for (const [lines, axis] of [[down, "y"], [over, "x"]] as const) {
    for (const points of lines.values()) {
      points.sort((a, b) => a[axis] - b[axis]);
      points.slice(1).forEach((point, index) => join(points[index]!, point));
    }
  }
  return { places, joined };
}

type Way = { length: number; points: Point[] };

// Dijkstra's algorithm: always go on from the nearest point that is not finished yet.
function shortestWay({ places, joined }: ReturnType<typeof buildNet>, from: string, to: string): Way {
  const start = places.get(from)!;
  const end = places.get(to)!;
  const reached = new Map([[key(start), { point: start, length: 0, before: "" }]]);
  const open = new Set([key(start)]);
  while (open.size > 0) {
    const now = [...open].reduce((best, next) => (reached.get(next)!.length < reached.get(best)!.length ? next : best));
    if (now === key(end)) break;
    open.delete(now);
    const { length } = reached.get(now)!;
    for (const next of joined.get(now) ?? []) {
      const known = reached.get(key(next.to));
      if (known && known.length <= length + next.length) continue;
      reached.set(key(next.to), { point: next.to, length: length + next.length, before: now });
      open.add(key(next.to));
    }
  }

  const points: Point[] = [];
  for (let at = key(end); at; at = reached.get(at)!.before) points.unshift(reached.get(at)!.point);
  // Only the corners: a point in the middle of a straight line says nothing.
  const corners = points.filter((point, index) => {
    const [before, after] = [points[index - 1], points[index + 1]];
    return !before || !after || !((before.x === point.x && point.x === after.x) || (before.y === point.y && point.y === after.y));
  });
  return { length: reached.get(key(end))!.length, points: corners };
}

// The drawing never changes while the server runs, so each net and each way is worked out once.
const nets = new Map<string, ReturnType<typeof buildNet>>();
const ways = new Map<string, Way>();
function net(floor: FloorKey, shape: Shape, withRooms: boolean) {
  const name = `${floor} ${shape} ${withRooms}`;
  if (!nets.has(name)) nets.set(name, buildNet(floor, shape, withRooms));
  return nets.get(name)!;
}
export function wayBetween(floor: FloorKey, from: string, to: string, shape: Shape): Way {
  const name = `${floor} ${shape} ${from} ${to}`;
  if (!ways.has(name)) ways.set(name, shortestWay(net(floor, shape, isRoom(from) || isRoom(to)), from, to));
  return ways.get(name)!;
}

// Is there such a place in the drawing? The database could name one that is not.
export const isOnPlan = ({ floor, zoneId }: Pick<Stop, "floor" | "zoneId">) => net(floor, "wide", isRoom(zoneId)).places.has(zoneId);

// The two drawings have different shapes, so the best order in one is not always the best in the other. The length is the sum of
// both: every screen then shows the same numbers, and turning the phone changes nothing.
const lengthBetween = (floor: FloorKey, from: string, to: string) =>
  shapes.reduce((sum, shape) => sum + wayBetween(floor, from, to, shape).length, 0);

type Order = { order: Stop[]; length: number };
// All orders of the stores of one floor. "end" is where the visitor has to be afterwards, if that matters.
// "known" keeps the answers of this one search: whoever stands at Prada with LEGO and Ecco left goes on in the same way, whatever came before.
function bestOrder(floor: FloorKey, from: string, stops: Stop[], end?: string, known = new Map<string, Order>()): Order {
  if (stops.length === 0) return { order: [], length: end ? lengthBetween(floor, from, end) : 0 };
  const question = `${from} ${stops.map(({ zoneId }) => zoneId).join()}`;
  const answer = known.get(question);
  if (answer) return answer;
  let best: Order = { order: [], length: Infinity };
  for (const stop of stops) {
    const rest = bestOrder(floor, stop.zoneId, stops.filter((other) => other !== stop), end, known);
    const length = lengthBetween(floor, from, stop.zoneId) + rest.length;
    if (length < best.length) best = { order: [stop, ...rest.order], length };
  }
  known.set(question, best);
  return best;
}

// "at" is where the visitor stands: one of the two entrances, the store they visited last, or the place they have marked (a QR code
// or a store beside them). The stores of that floor come first,
// then the others: nobody wants to ride the escalators twice.
export function planJourney(stops: Stop[], at: 0 | 1 | Stop): Journey {
  const floor = typeof at === "number" ? GROUND : at.floor;
  const place = typeof at === "number" ? entrance(at) : at.zoneId;
  const here = stops.filter((stop) => stop.floor === floor);
  const there = stops.filter((stop) => stop.floor !== floor);

  let best: Omit<Journey, "legs">;
  if (there.length === 0) best = { ...bestOrder(floor, place, here), hall: null };
  else {
    const plans = ([0, 1] as const).map((side) => {
      const first = bestOrder(floor, place, here, hall(side));
      const second = bestOrder(there[0]!.floor, hall(side), there);
      return { order: [...first.order, ...second.order], length: first.length + second.length, hall: side };
    });
    best = plans[1]!.length < plans[0]!.length ? plans[1]! : plans[0]!;
  }

  const legs = (shape: Shape) => {
    let [nowOn, now] = [floor, place];
    return best.order.flatMap((stop) => {
      const pieces: Leg[] = [];
      const go = (on: FloorKey, to: string) => pieces.push({ to: stop.slug, floor: on, points: wayBetween(on, now, to, shape).points });
      if (stop.floor !== nowOn) {
        go(nowOn, hall(best.hall!));
        [nowOn, now] = [stop.floor, hall(best.hall!)];
      }
      go(nowOn, stop.zoneId);
      now = stop.zoneId;
      return pieces;
    });
  };
  return { ...best, legs: { wide: legs("wide"), phone: legs("phone") } };
}
