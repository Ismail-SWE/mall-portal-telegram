// How strongly a store is coloured on the heat map of the statistics. Compared with the store that was chosen most in the
// whole mall, so that both floors can be compared: 0 = never chosen, 4 = nearly as often as the first one.
export type Level = 0 | 1 | 2 | 3 | 4;

export function heatLevel(count: number, most: number): Level {
  if (count <= 0 || most <= 0) return 0;
  const share = count / most;
  return share >= 0.7 ? 4 : share >= 0.5 ? 3 : share >= 0.25 ? 2 : 1;
}

const LARGEST = 34;
const SMALLEST = 18;
// The average width of a letter compared with its height, a little generous (as in floorPlan.ts).
const LETTER = 0.62;

// The name on one line under its number: smaller when it is long, and cut when it is too long even then.
export function heatName(name: string, width: number) {
  const space = width - 24;
  const size = Math.max(SMALLEST, Math.min(LARGEST, Math.floor(space / (name.length * LETTER))));
  const most = Math.floor(space / (size * LETTER));
  return { size, text: name.length > most ? `${name.slice(0, most - 1).trimEnd()}…` : name };
}
