import type { messages } from "../i18n/index.js";

// The drawing of a floor, in its own units: the template puts these numbers into an SVG that fits any screen.
// It is wide, like a real building: a phone shows a part of it and moves it sideways (public/js/map.js).
// Stores and service rooms stand mixed along the walls and in the islands between the passages. The 14 store places have
// the same numbers on both floors, about clockwise from the left entrance.
export const PLAN = { width: 2000, height: 1330 };
// How much wider than a phone screen the drawing is. The same number is in public/css/main.css (.plan).
export const PHONE_WIDTH = 2.375;

type FloorKey = "floor-1" | "floor-2";
// Which passage a place opens to.
type Side = "left" | "right" | "top" | "island" | "bottom" | "middle" | "outside";
type Pair = [number, number];
type Point = { x: number; y: number };
type Box = Point & { width: number; height: number };
type Place = Box & { side: Side };

// Every spot of the building. A store and a room can stand in any of them. Neighbours share a wall, as in a real building.
const top = (column: number): Place => ({
  x: column === 0 ? 40 : 55 + 210 * column, y: 40, width: column % 8 === 0 ? 225 : 210, height: 140, side: "top",
});
const left = (row: number): Place => ({ x: 40, y: 320 + 140 * row, width: 220, height: 140, side: "left" });
const right = (row: number): Place => ({ ...left(row), x: 1740, side: "right" });
const island = (column: number): Place => ({ x: [380, 660, 1060, 1340][column]!, y: 320, width: 280, height: 135, side: "island" });
const bottom = (x: number, width: number): Place => ({ x, y: 1020, width, height: 135, side: "bottom" });

// The outer wall, and the groups of rooms that stand wall to wall: each group throws one shadow on the floor.
export const SHELL = { x: 32, y: 32, width: 1936, height: 1131 };
export const blocks: Box[] = [
  { x: 40, y: 40, width: 1920, height: 140 },
  ...[40, 1740].map((x) => ({ x, y: 320, width: 220, height: 560 })),
  ...[380, 1060].map((x) => ({ x, y: 320, width: 560, height: 135 })),
  ...[620, 1060].map((x) => ({ x, y: 585, width: 320, height: 285 })),
  { x: 40, y: 1020, width: 390, height: 135 },
  { x: 550, y: 1020, width: 900, height: 135 },
  { x: 1570, y: 1020, width: 390, height: 135 },
];

const places = [
  bottom(550, 225),
  bottom(40, 205),
  left(2),
  left(0),
  top(1),
  top(3),
  island(0),
  top(5),
  top(7),
  right(0),
  right(2),
  bottom(1755, 205),
  bottom(1000, 225),
  bottom(1225, 225),
];

// The passages, where a visitor walks: three across the building and three along it.
const across = { top: 280, island: 550, bottom: 950 };
const along = { left: 320, middle: 1000, right: 1680 };
// Between the wall and what is outside.
const street = 1198;

// Zone IDs are the ones stores have in the database; they never change (scripts/seed-data.ts).
export function floorPlan(svgKey: FloorKey) {
  const floor = svgKey.slice("floor-".length);
  return places.map((place, index) => ({
    zoneId: `z-${floor}-${String(index + 1).padStart(2, "0")}`,
    ...place,
    centre: { x: place.x + place.width / 2, y: place.y + place.height / 2 },
    pin: pin(place),
    ...walls(place),
    // The mark of a store with a promotion, in the top right corner.
    mark: { x: place.x + place.width - 24, y: place.y + 24 },
  }));
}

// Where the tip of the pin stands: in the passage, in front of the place, so it does not cover the name.
function pin({ x, y, width, height, side }: Place): Point {
  if (side === "left" || side === "right") return { x: along[side], y: y + height / 2 + 35 };
  // Two rooms look at each other across the middle passage: each has the pin on its own side.
  if (side === "middle") return { x: x < along.middle ? along.middle - 25 : along.middle + 25, y: y + height / 2 + 35 };
  // Outside there is no passage: the pin stands on the place itself, at the end without the name.
  if (side === "outside") return { x: x + width - 45, y: y + height - 15 };
  return { x: x + width / 2, y: side === "bottom" ? y - 10 : across[side] };
}

const DOOR = 64;

// The walls of a place as SVG lines: solid at the back and the sides, glass towards the passage, and in the middle of the
// glass an open double door. "inner" is the shadow of the back and left walls on the floor inside.
function walls({ x, y, width, height, side }: Place) {
  // Outside there are no walls.
  if (side === "outside") return {};
  const [r, b] = [x + width, y + height];
  // The front from one end to the other, then the two corners behind it, and the direction out of the door.
  const [from, to, back, backEnd, out] = (
    side === "bottom" ? [[x, y], [r, y], [r, b], [x, b], [0, -1]]
    : side === "left" || (side === "middle" && x < along.middle) ? [[r, y], [r, b], [x, b], [x, y], [1, 0]]
    : side === "right" || side === "middle" ? [[x, y], [x, b], [r, b], [r, y], [-1, 0]]
    : [[x, b], [r, b], [r, y], [x, y], [0, 1]]
  ) as [Pair, Pair, Pair, Pair, Pair];
  const half = [Math.sign(to[0] - from[0]) * (DOOR / 2), Math.sign(to[1] - from[1]) * (DOOR / 2)] as const;
  const centre = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const;
  const open = [centre[0] - half[0], centre[1] - half[1]];
  const close = [centre[0] + half[0], centre[1] + half[1]];
  // The two leaves stand open into the passage, a little apart.
  const leaf = (way: 1 | -1) => `l${out[0] * 18 + Math.sign(half[0]) * 9 * way} ${out[1] * 18 + Math.sign(half[1]) * 9 * way}`;
  return {
    solid: `M${from}L${backEnd}L${back}L${to}`,
    glass: `M${from}L${open}M${close}L${to}`,
    door: `M${open}${leaf(-1)}M${close}${leaf(1)}`,
    inner: `M${x} ${y}h${width}v12h${12 - width}v${height - 12}h-12z`,
  };
}

// Where the ways begin: at the two entrances, and upstairs at the two escalators. The left one comes first.
export const starts: Record<FloorKey, [Point, Point]> = {
  "floor-1": [{ x: 490, y: 1180 }, { x: 1510, y: 1180 }],
  "floor-2": [{ x: 490, y: 885 }, { x: 1510, y: 885 }],
};

// Which of the two is nearer to a place: the one in the same half of the building.
export const nearest = ({ pin }: { pin: Point }): 0 | 1 => (pin.x < PLAN.width / 2 ? 0 : 1);

// The way to a place through the passages, corner by corner, from one of the two starts. Its end is the tip of the pin.
export function route(svgKey: FloorKey, place: { side: Side; pin: Point }, from: 0 | 1 = nearest(place)): Point[] {
  const { side, pin: end } = place;
  const start = starts[svgKey][from];
  const crossing = { x: start.x, y: across.bottom };
  if (side === "outside") return [start, { x: start.x, y: street }, { x: end.x, y: street }, end];
  if (side !== "top" && side !== "island") return [start, crossing, { x: end.x, y: across.bottom }, end];
  // To the upper passages: along the one that makes the way shortest.
  const length = (x: number) => Math.abs(x - start.x) + Math.abs(x - end.x);
  const x = Object.values(along).reduce((best, next) => (length(next) < length(best) ? next : best));
  return [start, crossing, { x, y: across.bottom }, { x, y: end.y }, end];
}

const LARGEST = 34;
const SMALLEST = 18;
// The average width of a letter compared with its height, a little generous.
const LETTER = 0.62;

// SVG text does not wrap by itself. A name that fits stays on one line; otherwise each word gets its own line
// (three at most), and a long word a smaller size.
export function placeName(name: string, width: number) {
  const words = name.trim().split(/\s+/);
  const whole = words.join(" ");
  const fits = whole.length * LETTER * LARGEST <= width - 24;
  const lines = fits ? [whole] : words.length > 3 ? [words[0]!, words[1]!, words.slice(2).join(" ")] : words;
  const longest = Math.max(...lines.map((line) => line.length));
  const size = Math.floor(Math.min(LARGEST, Math.max(SMALLEST, (width - 24) / (longest * LETTER))));
  // The name stands in the middle of the place, a little lower: the number is above it.
  const step = size * 1.1;
  return { size, lines: lines.map((text, index) => ({ text, y: Math.round((index - (lines.length - 1) / 2) * step + size * 0.35 + 12) })) };
}

// Rooms that are not stores. They can be chosen too: the map then shows the way to them. Each name is an icon in
// public/img/icons.svg and a text in "map.rooms" of the language files.
// ASSUMPTION: invented for the demo, the client has not sent a plan.
export type Room = keyof (typeof messages)["uz"]["map"]["rooms"];

const at = (room: Room, spot: Place) => ({ room, ...spot });
// Three rooms beside each pair of escalators.
const middle = (...names: Room[]) =>
  names.map((room, index) => ({ room, x: index < 3 ? 620 : 1060, y: 585 + 95 * (index % 3), width: 320, height: 95, side: "middle" as const }));
// Outside the building.
const outside = (room: Room, x: number, width: number) => ({ room, x, y: 1215, width, height: 95, side: "outside" as const });

// The spots that the stores leave free, in the same order on both floors.
const between = (...names: Room[]) => {
  const spots = [top(0), top(2), top(4), top(6), top(8), left(1), left(3), right(1), right(3), island(1), island(2), island(3)];
  return [...spots, bottom(245, 185), bottom(775, 225), bottom(1570, 185)].map((spot, index) => at(names[index]!, spot));
};

const rooms: Record<FloorKey, (Place & { room: Room })[]> = {
  "floor-1": [
    ...between(
      "supermarket", "pharmacy", "bank", "cosmetics", "cleaning",
      "toilet", "medical", "shoes", "toilet",
      "flowers", "exchange", "clock",
      "info", "gifts", "security",
    ),
    ...middle("baby", "lockers", "phone", "atelier", "optics", "travel"),
    outside("parking", 40, 370),
    outside("taxi", 570, 420),
    outside("bus", 1010, 420),
    outside("parking", 1590, 370),
  ],
  "floor-2": [
    ...between(
      "gym", "cinema", "playground", "bowling", "billiards",
      "toilet", "coworking", "dance", "toilet",
      "food", "books", "lounge",
      "gaming", "expo", "charging",
    ),
    ...middle("prayer", "baby", "photo", "office", "courses", "lockers"),
    outside("terrace", 40, 950),
    outside("sweets", 1010, 950),
  ],
};

// One size for all icons and, where the words allow it, for all names. A high room has its icon above the name, a low one beside it.
const ICON = 46;
const ROOM_NAME = 26;
export function floorRooms(svgKey: FloorKey, names: Record<Room, string>) {
  return rooms[svgKey].map((box, index, all) => {
    const high = box.height > 120;
    const space = high ? box.width - 20 : box.width - 100;
    const { size, lines } = wrap(names[box.room], space, high ? 68 : box.height - 12, ROOM_NAME);
    const step = size * 1.1;
    const middleY = box.y + box.height / 2 + (high ? 26 : 0);
    // The second toilet of a floor is "toilet-2" in the address.
    const same = all.slice(0, index).filter(({ room }) => room === box.room).length;
    return {
      ...box,
      id: same ? `${box.room}-${same + 1}` : box.room,
      name: names[box.room],
      pin: pin(box),
      ...walls(box),
      icon: high
        ? { size: ICON, x: box.x + (box.width - ICON) / 2, y: box.y + 16 }
        : { size: ICON, x: box.x + 24, y: box.y + (box.height - ICON) / 2 },
      size,
      anchor: high ? "middle" : "start",
      lines: lines.map((text, index) => ({
        text,
        x: high ? box.x + box.width / 2 : box.x + 88,
        y: Math.round(middleY + (index - (lines.length - 1) / 2) * step + size * 0.35),
      })),
    };
  });
}

// The largest letters with which the text fits into the space, as many words on a line as possible.
function wrap(text: string, width: number, height: number, largest: number) {
  const words = text.split(" ");
  for (let size = largest; ; size--) {
    const lines: string[] = [];
    for (const word of words) {
      const longer = `${lines.at(-1)} ${word}`;
      if (lines.length > 0 && longer.length * LETTER * size <= width) lines[lines.length - 1] = longer;
      else lines.push(word);
    }
    const fits = lines.length * size * 1.1 <= height && lines.every((line) => line.length * LETTER * size <= width);
    if (fits || size === 12) return { size, lines };
  }
}
