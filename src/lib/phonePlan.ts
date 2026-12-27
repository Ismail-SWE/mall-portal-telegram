import type { FloorKey, Place, Point } from "./floorPlan.js";

// The same floor drawn high instead of wide, for a phone held upright: all of it is on the screen, so nobody has to move it
// sideways. Every store and room keeps its number, its half of the building and its order along the walls (floorPlan.ts).
export const PHONE = { width: 1000, height: 1500 };

// Two passages go up from the two entrances, one crosses the building at the top and one at the bottom.
const along = [270, 730] as const;
const across = { top: 218, bottom: 1160 };
export const phonePassages = { along, across: Object.values(across) };
export const phoneStreet = 1392;

const top = (column: number): Place => ({ x: 15 + 245 * column, y: 15, width: 235, height: 105, side: "top" });
const row = (index: number) => 235 + 111 * index;
const left = (index: number): Place => ({ x: 15, y: row(index), width: 200, height: 101, side: "left" });
const right = (index: number): Place => ({ ...left(index), x: 785, side: "right" });
// The middle of the building: two columns back to back, each opens to its own passage. The escalators stand in rows 3 and 4.
const inner = (column: 0 | 1, index: number, rows = 1): Place => ({ x: column ? 505 : 325, y: row(index), width: 170, height: 111 * rows - 10, side: "middle" });
const bottom = (x: number, width: number): Place => ({ x, y: 1218, width, height: 105, side: "bottom" });
const outside = (x: number, width: number): Place => ({ x, y: 1405, width, height: 85, side: "outside" });

// In the order of "places" in floorPlan.ts: zone 01, 02 and so on.
export const phonePlaces = [
  bottom(325, 170), left(6), left(4), left(2), left(0), top(1), inner(0, 0, 2),
  top(3), right(1), right(3), right(5), right(7), bottom(785, 200), inner(1, 0),
];

// In the order of "rooms" in floorPlan.ts.
const inside = [
  top(0), left(1), top(2), right(0), right(2), left(3), left(5), right(4), right(6),
  inner(0, 2), inner(1, 1), inner(1, 2),
  left(7), bottom(15, 200), bottom(505, 170),
  inner(0, 5), inner(0, 6), inner(0, 7), inner(1, 5), inner(1, 6), inner(1, 7),
];
export const phoneRooms: Record<FloorKey, Place[]> = {
  "floor-1": [...inside, outside(15, 200), outside(260, 235), outside(505, 235), outside(785, 200)],
  "floor-2": [...inside, outside(15, 480), outside(505, 480)],
};

// The tip of the pin, in the passage beside the place. The rooms on both sides of a passage have it on their own side.
export function phonePin({ x, y, width, height, side }: Place): Point {
  const middle = { x: x + width / 2, y: y + height / 2 + 35 };
  if (side === "left") return { x: along[0] - 24, y: middle.y };
  if (side === "right") return { x: along[1] + 24, y: middle.y };
  if (side === "middle") return { x: middle.x < 500 ? along[0] + 24 : along[1] - 24, y: middle.y };
  if (side === "outside") return { x: x + width - 40, y: y + height - 8 };
  return { x: middle.x, y: side === "top" ? across.top : y - 8 };
}

export const phoneStarts: Record<FloorKey, [Point, Point]> = {
  "floor-1": [{ x: along[0], y: 1335 }, { x: along[1], y: 1335 }],
  "floor-2": [{ x: along[0], y: 670 }, { x: along[1], y: 670 }],
};

export function phoneRoute(svgKey: FloorKey, { side, pin: end }: { side: Place["side"]; pin: Point }, from: 0 | 1): Point[] {
  const start = phoneStarts[svgKey][from];
  if (side === "outside") return [start, { x: start.x, y: phoneStreet }, { x: end.x, y: phoneStreet }, end];
  if (side === "top") return [start, { x: start.x, y: end.y }, end];
  if (side === "bottom") return [start, { x: start.x, y: across.bottom }, { x: end.x, y: across.bottom }, end];
  const own = along[end.x < 500 ? 0 : 1];
  if (own === start.x) return [start, { x: own, y: end.y }, end];
  // To the other passage by the crossing that makes the way shorter.
  const length = (y: number) => Math.abs(start.y - y) + Math.abs(end.y - y);
  const y = length(across.top) < length(across.bottom) ? across.top : across.bottom;
  return [start, { x: start.x, y }, { x: own, y }, { x: own, y: end.y }, end];
}
