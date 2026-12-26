import type { messages } from "../i18n/index.js";
import { PHONE, phonePassages, phonePin, phonePlaces, phoneRooms, phoneRoute, phoneStarts, phoneStreet } from "./phonePlan.js";

// The drawing of a floor, in its own units: the template puts these numbers into an SVG that fits any screen.
// It is wide, like a real building. A phone gets the same floor drawn high (phonePlan.ts): shape "phone" in the functions below.
// Stores and service rooms stand mixed along the walls and in the islands between the passages. The 14 store places have
// the same numbers on both floors, about clockwise from the left entrance.
export const PLAN = { width: 2000, height: 1250 };
export type Shape = "wide" | "phone";
export const sizes: Record<Shape, typeof PLAN> = { wide: PLAN, phone: PHONE };

export type FloorKey = "floor-1" | "floor-2";
// Which passage a place opens to.
type Side = "left" | "right" | "top" | "island" | "bottom" | "middle" | "outside";
export type Point = { x: number; y: number };
type Box = Point & { width: number; height: number };
export type Place = Box & { side: Side };

// Every spot of the building. A store and a room can stand in any of them.
const top = (column: number): Place => ({ x: 40 + 215 * column, y: 40, width: 200, height: 140, side: "top" });
const left = (row: number): Place => ({ x: 40, y: 300 + 150 * row, width: 220, height: row === 3 ? 115 : 130, side: "left" });
const right = (row: number): Place => ({ ...left(row), x: 1740, side: "right" });
const island = (column: number): Place => ({ x: [380, 670, 1060, 1350][column]!, y: 300, width: 270, height: 130, side: "island" });
const bottom = (x: number, width: number): Place => ({ x, y: 965, width, height: 130, side: "bottom" });

const places = [
  bottom(550, 210),
  bottom(40, 220),
  left(2),
  left(0),
  top(1),
  top(3),
  island(0),
  top(5),
  top(7),
  right(0),
  right(2),
  bottom(1740, 220),
  bottom(1010, 210),
  bottom(1240, 210),
];

// The passages, where a visitor walks: three across the building and three along it.
const across = { top: 285, island: 520, bottom: 905 };
const along = { left: 320, middle: 1000, right: 1680 };
// The same passages for the journey through several stores (journeyPlan.ts).
export const passages: Record<Shape, { along: readonly number[]; across: readonly number[] }> = {
  wide: { along: Object.values(along), across: Object.values(across) },
  phone: phonePassages,
};
// Between the wall and what is outside.
const street = 1130;
export const streets: Record<Shape, number> = { wide: street, phone: phoneStreet };

// Zone IDs are the ones stores have in the database; they never change (scripts/seed-data.ts).
export function floorPlan(svgKey: FloorKey, shape: Shape = "wide") {
  const floor = svgKey.slice("floor-".length);
  return (shape === "phone" ? phonePlaces : places).map((place, index) => ({
    zoneId: `z-${floor}-${String(index + 1).padStart(2, "0")}`,
    ...place,
    centre: { x: place.x + place.width / 2, y: place.y + place.height / 2 },
    pin: pin(place, shape),
    // The mark of a store with a promotion, in the top right corner.
    mark: { x: place.x + place.width - 24, y: place.y + 24 },
  }));
}

// Where the tip of the pin stands: in the passage, in front of the place, so it does not cover the name.
function pin(place: Place, shape: Shape): Point {
  if (shape === "phone") return phonePin(place);
  const { x, y, width, height, side } = place;
  if (side === "left" || side === "right") return { x: along[side], y: y + height / 2 + 35 };
  // Two rooms look at each other across the middle passage: each has the pin on its own side.
  if (side === "middle") return { x: x < along.middle ? along.middle - 25 : along.middle + 25, y: y + height / 2 + 35 };
  // Outside there is no passage: the pin stands on the place itself, at the end without the name.
  if (side === "outside") return { x: x + width - 45, y: y + height - 15 };
  return { x: x + width / 2, y: side === "bottom" ? y - 10 : across[side] };
}

// Where the ways begin: at the two entrances, and upstairs at the two escalators. The left one comes first.
export const starts: Record<Shape, Record<FloorKey, [Point, Point]>> = {
  wide: {
    "floor-1": [{ x: 490, y: 1110 }, { x: 1510, y: 1110 }],
    "floor-2": [{ x: 490, y: 820 }, { x: 1510, y: 820 }],
  },
  phone: phoneStarts,
};

// Which of the two is nearer to a place: the one in the same half of the building.
export const nearest = ({ pin }: { pin: Point }, shape: Shape = "wide"): 0 | 1 => (pin.x < sizes[shape].width / 2 ? 0 : 1);

// The way to a place through the passages, corner by corner, from one of the two starts. Its end is the tip of the pin.
export function route(svgKey: FloorKey, place: { side: Side; pin: Point }, from: 0 | 1, shape: Shape = "wide"): Point[] {
  if (shape === "phone") return phoneRoute(svgKey, place, from);
  const { side, pin: end } = place;
  const start = starts.wide[svgKey][from];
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
// "low" is how far under the middle of the place it stands: on the wide drawing the number is above it.
export function placeName(name: string, width: number, low = 12) {
  const words = name.trim().split(/\s+/);
  const whole = words.join(" ");
  const fits = whole.length * LETTER * LARGEST <= width - 24;
  const lines = fits ? [whole] : words.length > 3 ? [words[0]!, words[1]!, words.slice(2).join(" ")] : words;
  const longest = Math.max(...lines.map((line) => line.length));
  const size = Math.floor(Math.min(LARGEST, Math.max(SMALLEST, (width - 24) / (longest * LETTER))));
  const step = size * 1.1;
  return { size, lines: lines.map((text, index) => ({ text, y: Math.round((index - (lines.length - 1) / 2) * step + size * 0.35 + low) })) };
}

// Rooms that are not stores. They can be chosen too: the map then shows the way to them. Each name is an icon in
// public/img/icons.svg and a text in "map.rooms" of the language files.
// ASSUMPTION: invented for the demo, the client has not sent a plan.
export type Room = keyof (typeof messages)["uz"]["map"]["rooms"];

const at = (room: Room, spot: Place) => ({ room, ...spot });
// Three rooms beside each pair of escalators.
const middle = (...names: Room[]) =>
  names.map((room, index) => ({ room, x: index < 3 ? 620 : 1060, y: 550 + 90 * (index % 3), width: 320, height: 75, side: "middle" as const }));
// Outside the building.
const outside = (room: Room, x: number, width: number) => ({ room, x, y: 1140, width, height: 100, side: "outside" as const });

// The spots that the stores leave free, in the same order on both floors.
const between = (...names: Room[]) => {
  const spots = [top(0), top(2), top(4), top(6), top(8), left(1), left(3), right(1), right(3), island(1), island(2), island(3)];
  return [...spots, bottom(280, 150), bottom(780, 210), bottom(1570, 150)].map((spot, index) => at(names[index]!, spot));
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

// The rooms of one floor with their names in the address. The second toilet of a floor is "toilet-2".
export const roomSpots = (svgKey: FloorKey, shape: Shape = "wide") =>
  rooms[svgKey].map((spot, index, all) => {
    const box = shape === "phone" ? { ...phoneRooms[svgKey][index]!, room: spot.room } : spot;
    const same = all.slice(0, index).filter(({ room }) => room === box.room).length;
    return { ...box, id: same ? `${box.room}-${same + 1}` : box.room, pin: pin(box, shape) };
  });

// A high room has its icon above the name, a low one beside it.
// On a phone the names would be too small to read: there a room shows only its icon, and a tap tells its name.
export function floorRooms(svgKey: FloorKey, names: Record<Room, string>, shape: Shape = "wide") {
  const phone = shape === "phone";
  return roomSpots(svgKey, shape).map((box) => {
    const high = box.height > 120;
    const space = high ? box.width - 24 : box.width - 92;
    const { size, lines } = wrap(names[box.room], space, high ? 60 : box.height - 12, high ? 30 : 28);
    const step = size * 1.1;
    const icon = phone ? 58 : 48;
    const middleY = box.y + box.height / 2 + (high ? 30 : 0);
    return {
      ...box,
      name: names[box.room],
      icon: phone
        ? { size: icon, x: box.x + (box.width - icon) / 2, y: box.y + (box.height - icon) / 2 }
        : high
          ? { size: icon, x: box.x + (box.width - icon) / 2, y: box.y + 14 }
          : { size: icon, x: box.x + 18, y: box.y + (box.height - icon) / 2 },
      size,
      anchor: high ? "middle" : "start",
      lines: phone ? [] : lines.map((text, index) => ({
        text,
        x: high ? box.x + box.width / 2 : box.x + 80,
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
