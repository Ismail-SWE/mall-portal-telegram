import type { messages } from "../i18n/index.js";

// The drawing of a floor, in its own units: the template puts these numbers into an SVG that fits any screen.
// It is wide, like a real building: a phone shows about half of it and moves it sideways (public/js/map.js).
// The 14 store places stand along the walls and at the top. Their numbers go clockwise from the entrance, the same on
// both floors. Service rooms fill the rest.
export const PLAN = { width: 1600, height: 1240 };
// How much wider than a phone screen the drawing is. The same number is in public/css/main.css (.plan).
export const PHONE_WIDTH = 1.9;

type FloorKey = "floor-1" | "floor-2";
type Side = "left" | "right" | "top" | "bottom";
type Point = { x: number; y: number };
type Box = Point & { width: number; height: number };
type Place = Box & { side: Side };

const left = (row: number): Place => ({ x: 40, y: 280 + 150 * row, width: 220, height: 130, side: "left" });
const right = (row: number): Place => ({ ...left(row), x: 1340, side: "right" });
const top = (column: number): Place => ({ x: 360 + 225 * column, y: 280, width: 205, height: 130, side: "top" });
const bottom = (x: number): Place => ({ x, y: 950, width: 250, height: 130, side: "bottom" });

const places = [bottom(310), bottom(40), ...[2, 1, 0].map(left), ...[0, 1, 2, 3].map(top), ...[0, 1, 2].map(right), bottom(1310), bottom(1040)];

// The passages between the rooms, where a visitor walks: two across the building and one along each side wall.
const passage = { upper: 500, lower: 905, left: 310, right: 1290 };

// Zone IDs are the ones stores have in the database; they never change (scripts/seed-data.ts).
export function floorPlan(svgKey: FloorKey) {
  const floor = svgKey.slice("floor-".length);
  return places.map((place, index) => ({
    zoneId: `z-${floor}-${String(index + 1).padStart(2, "0")}`,
    ...place,
    centre: { x: place.x + place.width / 2, y: place.y + place.height / 2 },
    pin: pin(place),
    // The mark of a store with a promotion, in the top right corner.
    mark: { x: place.x + place.width - 24, y: place.y + 24 },
  }));
}

// Where the tip of the pin stands: in the passage, in front of the place, so it does not cover the name.
function pin({ x, y, width, height, side }: Place): Point {
  if (side === "top") return { x: x + width / 2, y: passage.upper };
  if (side === "bottom") return { x: x + width / 2, y: y - 10 };
  return { x: passage[side], y: y + height / 2 + 35 };
}

// Where the way to a store begins: at the entrance, and upstairs at the escalators.
export const starts: Record<FloorKey, Point> = { "floor-1": { x: 800, y: 1100 }, "floor-2": { x: 800, y: 810 } };

// The way to a place through the passages, corner by corner. Its end is the tip of the pin.
export function route(svgKey: FloorKey, { side, pin: end }: { side: Side; pin: Point }): Point[] {
  const start = starts[svgKey];
  const crossing = { x: start.x, y: passage.lower };
  if (side === "bottom") return [start, crossing, { x: end.x, y: passage.lower }, end];
  const wall = passage[side === "top" ? (end.x < start.x ? "left" : "right") : side];
  const corner = { x: wall, y: passage.lower };
  return side === "top" ? [start, crossing, corner, { x: wall, y: passage.upper }, end] : [start, crossing, corner, end];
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

// Rooms that are not stores: nobody chooses them, they help to find the way. Each name is an icon in
// public/img/icons.svg and a text in "map.rooms" of the language files.
// ASSUMPTION: invented for the demo, the client has not sent a plan.
export type Room = keyof (typeof messages)["uz"]["map"]["rooms"];

// Rooms of the same size side by side along the top wall.
const topWall = (...names: Room[]) => {
  const width = (1520 - 20 * (names.length - 1)) / names.length;
  return names.map((room, index) => ({ room, x: 40 + index * (width + 20), y: 40, width, height: 140 }));
};
// Three rooms on each side of the escalators.
const centre = (...names: Room[]) =>
  names.map((room, index) => ({ room, x: index < 3 ? 380 : 930, y: 540 + 90 * (index % 3), width: 290, height: 75 }));
// Under the stores of the side walls.
const sides = (first: Room, second: Room) => [first, second].map((room, index) => ({ room, x: index ? 1340 : 40, y: 730, width: 220, height: 115 }));
// Outside the building.
const outside = (room: Room, x: number, width: number) => ({ room, x, y: 1130, width, height: 100 });

const rooms: Record<FloorKey, (Box & { room: Room })[]> = {
  "floor-1": [
    ...topWall("supermarket", "pharmacy", "bank", "cosmetics", "cleaning"),
    ...centre("toilet", "baby", "lockers", "exchange", "phone", "flowers"),
    ...sides("medical", "shoes"),
    { room: "info", x: 580, y: 950, width: 150, height: 130 },
    { room: "security", x: 870, y: 950, width: 150, height: 130 },
    outside("parking", 40, 660),
    outside("taxi", 900, 320),
    outside("bus", 1240, 320),
  ],
  "floor-2": [
    ...topWall("gym", "cinema", "bowling", "playground"),
    ...centre("toilet", "prayer", "baby", "photo", "books", "office"),
    ...sides("coworking", "toilet"),
    { room: "food", x: 580, y: 950, width: 440, height: 130 },
    outside("terrace", 40, 750),
    outside("sweets", 810, 750),
  ],
};

// A high room has its icon above the name, a low one beside it.
export function floorRooms(svgKey: FloorKey, names: Record<Room, string>) {
  return rooms[svgKey].map((box) => {
    const high = box.height > 120;
    const space = high ? box.width - 24 : box.width - 92;
    const { size, lines } = wrap(names[box.room], space, high ? 60 : box.height - 12, high ? 30 : 28);
    const step = size * 1.1;
    const icon = 48;
    const middleY = box.y + box.height / 2 + (high ? 30 : 0);
    return {
      ...box,
      name: names[box.room],
      icon: high
        ? { size: icon, x: box.x + (box.width - icon) / 2, y: box.y + 14 }
        : { size: icon, x: box.x + 18, y: box.y + (box.height - icon) / 2 },
      size,
      anchor: high ? "middle" : "start",
      lines: lines.map((text, index) => ({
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
