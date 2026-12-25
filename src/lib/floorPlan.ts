// The drawing of a floor, in its own units: the template puts these numbers into an SVG that fits any screen.
// Stores: six on each side and two at the bottom, large enough for a finger on a 360 px phone. Their numbers go
// clockwise from the bottom left corner, the same on both floors. Other rooms: along the top and in the middle.
export const PLAN = { width: 1000, height: 1390 };

type Side = "left" | "right" | "bottom";
type Box = { x: number; y: number; width: number; height: number };
type Place = Box & { side: Side };

const left = (row: number): Place => ({ x: 40, y: 230 + 160 * row, width: 240, height: 140, side: "left" });
const right = (row: number): Place => ({ ...left(row), x: 720, side: "right" });
const bottom = (x: number): Place => ({ x, y: 1190, width: 300, height: 160, side: "bottom" });

const places = [bottom(40), ...[5, 4, 3, 2, 1, 0].map(left), ...[0, 1, 2, 3, 4, 5].map(right), bottom(660)];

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
  // The two bottom stores have the pin beside them: above them stand other stores.
  const beside = side === "bottom" ? x < PLAN.width / 2 : side === "left";
  return { x: beside ? x + width + 40 : x - 40, y: y + height / 2 + 35 };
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

// Rooms that are not stores: nobody chooses them, they help to find the way. The icon names are in public/img/icons.svg,
// the texts in "map.rooms" of the language files. ASSUMPTION: invented for the demo, the client has not sent a plan.
export type Room = "pharmacy" | "bank" | "parking" | "toilet" | "baby" | "info" | "lockers" | "gym" | "cinema" | "prayer" | "playground" | "office" | "food";

// The four rooms in the middle, two on each side of the escalators.
const middle = (row: number): Box => ({ x: 370, y: [300, 420, 880, 1000][row]!, width: 260, height: 104 });

const rooms: Record<"floor-1" | "floor-2", (Box & { room: Room })[]> = {
  "floor-1": [
    { room: "pharmacy", x: 40, y: 40, width: 293, height: 170 },
    { room: "bank", x: 353, y: 40, width: 294, height: 170 },
    { room: "parking", x: 667, y: 40, width: 293, height: 170 },
    { room: "toilet", ...middle(0) },
    { room: "baby", ...middle(1) },
    { room: "lockers", ...middle(2) },
    { room: "info", ...middle(3) },
  ],
  "floor-2": [
    { room: "gym", x: 40, y: 40, width: 450, height: 170 },
    { room: "cinema", x: 510, y: 40, width: 450, height: 170 },
    { room: "toilet", ...middle(0) },
    { room: "prayer", ...middle(1) },
    { room: "playground", ...middle(2) },
    { room: "office", ...middle(3) },
    { room: "food", x: 410, y: 1190, width: 180, height: 160 },
  ],
};

// A high room has its icon above the name, a low one beside it.
export function floorRooms(svgKey: "floor-1" | "floor-2", names: Record<Room, string>) {
  return rooms[svgKey].map((box) => {
    const high = box.height > 120;
    const space = high ? box.width - 24 : box.width - 92;
    const { size, lines } = wrap(names[box.room], space, high ? 30 : 26);
    const step = size * 1.1;
    const icon = high ? 60 : 48;
    const middleY = box.y + box.height / 2 + (high ? 34 : 0);
    return {
      ...box,
      name: names[box.room],
      icon: high
        ? { size: icon, x: box.x + (box.width - icon) / 2, y: box.y + 22 }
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

// As many words on a line as fit. A word longer than the line makes all the letters smaller.
function wrap(text: string, width: number, largest: number) {
  const words = text.split(" ");
  const size = Math.floor(Math.min(largest, width / (Math.max(...words.map((word) => word.length)) * LETTER)));
  const lines: string[] = [];
  for (const word of words) {
    const longer = `${lines.at(-1)} ${word}`;
    if (lines.length > 0 && longer.length * LETTER * size <= width) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return { size, lines };
}
