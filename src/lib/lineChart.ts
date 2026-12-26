// The points of a line chart, ready for an SVG. Drawn by the server: the admin panel allows no foreign scripts and no styles inside
// the page (adminSession.ts), and this way needs neither.

type Day = { count: number | null };

const TOP = 16;
const BELOW = 30;

// The highest line of the grid and the way between two lines: 1, 2 or 5 with zeros, so that they can be read at a glance.
export function scale(highest: number): { top: number; step: number } {
  const rough = Math.max(1, highest) / 4;
  const ten = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].find((times) => times * ten >= rough)! * ten);
  return { top: Math.ceil(Math.max(1, highest) / step) * step, step };
}

export function lineChart({ now, before, width, height, names, labels, unfinished }: { now: Day[]; before: Day[] | null; width: number; height: number; names: number; labels: string[]; unfinished: boolean }) {
  const { top, step } = scale(Math.max(...[...now, ...(before ?? [])].map(({ count }) => count ?? 0)));
  const lines = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);
  // Room for the longest number.
  const left = 14 + String(top).length * 8;
  const bottom = height - BELOW;
  // ...and for the number at the end of the line.
  const right = width - Math.max(44, 20 + String(top).length * 8);
  const wide = (right - left) / Math.max(1, now.length - 1);
  const x = (index: number) => Math.round((left + index * wide) * 10) / 10;
  const y = (count: number) => Math.round((bottom - (count / top) * (bottom - TOP)) * 10) / 10;

  // The days before the counting began are left empty, the line does not lie on zero there.
  const points = (days: Day[]) => days.flatMap(({ count }, index) => (count === null ? [] : [{ x: x(index), y: y(count), count }]));
  const path = (list: { x: number; y: number }[]) => (list.length > 1 ? `M${list.map((point) => `${point.x} ${point.y}`).join("L")}` : "");
  const all = points(now);
  const last = all.at(-1);
  // Not every day gets its name under the chart; the last one always does.
  const every = Math.max(1, Math.ceil(now.length / names));

  return {
    width,
    height,
    left,
    right,
    grid: lines.map((count) => ({ y: y(count), text: count, textY: y(count) + 4, textX: left - 8 })),
    before: before && path(points(before)),
    // Today is still going on: the way to it is dotted, so that it does not look like a fall.
    line: path(unfinished ? all.slice(0, -1) : all),
    dotted: unfinished ? path(all.slice(-2)) : "",
    area: all.length > 1 ? `${path(all)}L${last!.x} ${bottom}L${all[0]!.x} ${bottom}Z` : "",
    end: last && { ...last, textX: last.x + 10, textY: last.y + 4 },
    names: labels.flatMap((text, index) => ((now.length - 1 - index) % every === 0 ? [{ x: x(index), y: height - 8, text }] : [])),
    // A strip for each day, much wider than the line, for the mouse.
    strips: now.map((_, index) => ({ x: Math.round((x(index) - wide / 2) * 10) / 10, width: Math.round(wide * 10) / 10, middle: x(index), top: TOP, height: bottom - TOP, bottom })),
  };
}
