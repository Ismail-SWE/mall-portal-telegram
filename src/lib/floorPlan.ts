// The drawing of a floor, in its own units: the template puts these numbers into an SVG that fits any screen.
// Four places stand along the top, four on each side and two at the bottom. They are large enough for a finger
// on a 360 px phone. The numbers go clockwise from the bottom left corner, the same on both floors.
export const PLAN = { width: 1000, height: 1060 };

type Side = "top" | "left" | "right" | "bottom";
type Place = { x: number; y: number; width: number; height: number; side: Side };

const left = (row: number): Place => ({ x: 40, y: 220 + 160 * row, width: 240, height: 140, side: "left" });
const right = (row: number): Place => ({ ...left(row), x: 720, side: "right" });
const top = (column: number): Place => ({ x: 40 + 235 * column, y: 40, width: 215, height: 160, side: "top" });
const bottom = (x: number): Place => ({ x, y: 860, width: 300, height: 160, side: "bottom" });

const places = [
  bottom(40),
  ...[3, 2, 1, 0].map(left),
  ...[0, 1, 2, 3].map(top),
  ...[0, 1, 2, 3].map(right),
  bottom(660),
];

// Zone IDs are the ones stores have in the database; they never change (scripts/seed-data.ts).
export function floorPlan(svgKey: "floor-1" | "floor-2") {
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
function pin({ x, y, width, height, side }: Place) {
  if (side === "top") return { x: x + width / 2, y: y + height + 78 };
  if (side === "bottom") return { x: x + width / 2, y: y - 8 };
  return { x: side === "left" ? x + width + 40 : x - 40, y: y + height / 2 + 35 };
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
