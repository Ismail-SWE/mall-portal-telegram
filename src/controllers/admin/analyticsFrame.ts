import type { Request } from "express";
import { statsOn } from "../../config/env.js";
import { lineChart } from "../../lib/lineChart.js";
import { readCookie } from "../../lib/readCookie.js";
import { addDays, daysBetween, startOfDay, tashkentDay } from "../../lib/tashkentTime.js";
import { NO_STATS } from "../../middleware/stats.js";
import { MAX_DAYS, type readSteps, readStats, type Step } from "../../services/statsReport.js";
import type { readCouponSteps } from "../../services/couponReport.js";
import { statsView } from "../../validators/adminLists.js";
import { address } from "./lists.js";

// What all pages of the statistics share: the chosen days and channel, the tabs, the line chart and the small bars.

export type Stats = Awaited<ReturnType<typeof readStats>>;

const HOME = "/admin/analytics";
const TABS = [[HOME, "Umumiy"], [`${HOME}/audience`, "Auditoriya"], [`${HOME}/stores`, "Do'konlar va qidiruv"], [`${HOME}/map`, "Xarita"], [`${HOME}/journeys`, "Journey"], [`${HOME}/promotions`, "Aksiyalar"]] as const;
const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const SHORT = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];
const PERIODS = [["today", "Bugun"], ["7", "7 kun"], ["30", "30 kun"], ["dates", "Sana"]] as const;
const CHANNELS = { "": "Hammasi", site: "Sayt", miniapp: "Mini App", bot: "Bot" };

export const number = new Intl.NumberFormat("ru");
const clock = new Intl.DateTimeFormat("ru", { timeStyle: "short", timeZone: "Asia/Tashkent" });

// "2027-01-04" → "4-yanvar"
const split = (day: string) => day.split("-").map(Number) as [number, number, number];
const dayText = (day: string) => `${split(day)[2]}-${MONTHS[split(day)[1] - 1]}`;
const shortText = (day: string) => `${split(day)[2]}-${SHORT[split(day)[1] - 1]}`;
function rangeText(from: string, to: string): string {
  const [[year, month, first], [lastYear, lastMonth]] = [split(from), split(to)];
  if (from === to) return `${dayText(from)}, ${year}`;
  if (year !== lastYear) return `${dayText(from)}, ${year} – ${dayText(to)}, ${lastYear}`;
  return month === lastMonth ? `${first}–${dayText(to)}, ${year}` : `${dayText(from)} – ${dayText(to)}, ${year}`;
}

type View = ReturnType<typeof statsView.parse>;

// The chosen days. Wrong ones are not guessed: the last 7 days are shown, and the form says what is wrong.
function daysOf({ period, from, to }: View, today: string, asked: boolean): { from: string; to: string; problem?: string } {
  const week = { from: addDays(today, -6), to: today };
  if (period === "today") return { from: today, to: today };
  if (period !== "dates") return { from: addDays(today, 1 - Number(period)), to: today };
  if (!from || !to) return asked ? { ...week, problem: "Ikkala sanani ham tanlang." } : week;
  if (from > to) return { ...week, problem: "Boshlanish sanasi tugash sanasidan keyin turibdi." };
  if (to > today) return { ...week, problem: "Kelajakdagi kunlar uchun ma'lumot yo'q." };
  if (daysBetween(startOfDay(from), startOfDay(to)) >= MAX_DAYS) return { ...week, problem: `Ko'pi bilan ${MAX_DAYS} kunni tanlash mumkin.` };
  return { from, to };
}

// "path" is the address of this page. "tab" is the tab it belongs to, when the page is deeper than the tab.
// "kept": what this page itself was asked for; it stays when another time or channel is chosen.
export async function analyticsPage(req: Request, path: string, { tab = path, store, together, kept = {} }: { tab?: string; store?: string; together?: "pairs" | "sets"; kept?: Record<string, string | undefined> } = {}) {
  const now = new Date();
  const today = tashkentDay(now);
  const view = statsView.parse(req.query);
  const { problem, from, to } = daysOf(view, today, "from" in req.query || "to" in req.query);
  const { channel, period } = view;
  const stats = await readStats({ from, to, channel, store, together, now });

  const chosen = { period, channel, ...(period === "dates" && { from, to }) };
  const link = (to: string, more: object = {}) => `${to}?${address({ ...chosen, ...more })}`;
  return {
    stats,
    channel,
    chosen,
    link,
    today,
    from,
    to,
    period,
    page: {
      layout: "admin",
      title: "Analitika",
      section: { analytics: true },
      path,
      tabs: TABS.map(([url, name]) => ({ name, url: link(url), selected: url === tab })),
      when: from === to && to === today ? `Bugun, ${clock.format(now)} gacha` : rangeText(from, to),
      periods: PERIODS.map(([value, name]) => ({ name, selected: value === period, url: `${path}?${address({ period: value, channel, ...kept })}` })),
      channels: Object.entries(CHANNELS).map(([value, name]) => ({ name, selected: value === (channel ?? ""), url: link(path, { channel: value, ...kept }) })),
      dates: period === "dates" && { from, to, today, problem, hidden: Object.entries({ channel, ...kept }).flatMap(([name, value]) => (value ? [{ name, value }] : [])) },
      off: !statsOn(),
      // The first day is told only when the chosen days reach behind it.
      since: stats.since && stats.since > from ? `${dayText(stats.since)}, ${split(stats.since)[0]}` : undefined,
      never: stats.since === null,
      any: stats.any,
      counted: readCookie(req, NO_STATS) !== "1",
    },
  };
}

type Count = { count: number | null; coming?: boolean };
type Drawing = { title: string; first: string; second?: string; now: Count[]; before: Count[] | null; beforeName?: string; names: string[]; beforeNames?: string[]; labels: string[]; note?: string; wide: number; narrow: number };

const said = ({ count, coming }: Count) => (count !== null ? number.format(count) : coming ? "hali kelmagan" : "hisoblanmagan");

// "names" stand in the table and beside the mouse, the short "labels" under the drawing. "note": the last point is not finished.
function drawn({ title, first, second, now, before, beforeName, names, beforeNames, labels, note, wide, narrow }: Drawing) {
  const drawing = { now, before, labels, unfinished: Boolean(note) };
  return {
    title,
    first,
    second,
    before: before ? beforeName : undefined,
    note,
    // A drawing that only shrinks has letters too small to read on a phone.
    shapes: [lineChart({ ...drawing, width: 1000, height: 270, names: wide }), lineChart({ ...drawing, width: 340, height: 220, names: narrow })].map((shape, index) => ({
      ...shape,
      size: index === 0 ? "wide" : "narrow",
      strips: shape.strips.map((strip, at) => ({ ...strip, title: `${names[at]}${second ? `, ${second.toLowerCase()}` : ""}: ${said(now[at]!)}${before ? `\n${beforeNames![at]}: ${said(before[at]!)}` : ""}` })),
    })),
    rows: now.flatMap(({ count, coming }, index) => (coming ? [] : [{ day: names[index], count: count ?? "–", before: before?.[index]?.count ?? "–" }])).reverse(),
  };
}

// One line for the chosen days and one for the days before them. Nothing for a single day.
export function chartOf({ days, daysBefore }: Stats, title: string, unfinished: boolean) {
  if (days.length < 2) return undefined;
  return drawn({
    title,
    first: "Kun",
    now: days,
    before: daysBefore,
    beforeName: `Oldingi ${days.length} kun`,
    names: days.map(({ day }) => dayText(day)),
    beforeNames: daysBefore?.map(({ day }) => dayText(day)),
    labels: days.map(({ day }) => shortText(day)),
    note: unfinished ? "Bugungi kun hali tugamagan, u uzuq chiziq bilan ko'rsatilgan." : undefined,
    wide: 8,
    narrow: 4,
  });
}

export const STEPS: Record<Step, { name: string; title: string; first: string; note: string }> = {
  hour: { name: "Soat", title: "soatma-soat", first: "Soat", note: "Hozirgi soat hali tugamagan, u uzuq chiziq bilan ko'rsatilgan." },
  day: { name: "Kun", title: "kunma-kun", first: "Kun", note: "Bugungi kun hali tugamagan, u uzuq chiziq bilan ko'rsatilgan." },
  week: { name: "Hafta", title: "haftama-hafta", first: "Hafta", note: "Bu hafta hali tugamagan, u uzuq chiziq bilan ko'rsatilgan." },
  month: { name: "Oy", title: "oyma-oy", first: "Oy", note: "Bu oy hali tugamagan, u uzuq chiziq bilan ko'rsatilgan." },
};

const clockText = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

// The same number by the hour, day, week or month.
export function stepsOf({ points, before, unfinished, since }: Awaited<ReturnType<typeof readSteps>>, step: Step, title: string) {
  const { title: steps, first, note } = STEPS[step];
  const nameOf = (point: (typeof points)[number]) => {
    if ("hour" in point) return `${dayText(point.start)}, ${clockText(point.hour)}–${clockText(point.hour + 1)}`;
    if (step === "month") return `${MONTHS[split(point.start)[1] - 1]}, ${split(point.start)[0]}`;
    return step === "week" ? rangeText(point.start, point.end) : dayText(point.start);
  };
  const [from, last] = [points[0]!, points.at(-1)!];
  return {
    ...drawn({
      title: `${title}, ${steps}`,
      first,
      now: points,
      before,
      beforeName: before ? dayText(before[0]!.start) : undefined,
      names: points.map(nameOf),
      beforeNames: before?.map(nameOf),
      labels: points.map((point) => ("hour" in point ? clockText(point.hour) : step === "month" ? SHORT[split(point.start)[1] - 1]! : shortText(point.start))),
      note: unfinished ? note : undefined,
      wide: step === "hour" ? 24 : 12,
      narrow: 6,
    }),
    partly: since && `Hisoblash ${dayText(since)} kuni boshlangan, shuning uchun birinchi ${first.toLowerCase()} to'liq emas.`,
    now: "hour" in from ? dayText(from.start) : undefined,
    range: "end" in last ? rangeText(from.start, last.end) : rangeText(from.start, from.start),
  };
}

// Two lines in one drawing: given and used coupons.
export function couponSteps({ issued, used, unfinished }: Awaited<ReturnType<typeof readCouponSteps>>, step: Exclude<Step, "hour">) {
  const { title, first, note } = STEPS[step];
  const names = issued.map(({ start, end }) => (step === "month" ? `${MONTHS[split(start)[1] - 1]}, ${split(start)[0]}` : step === "week" ? rangeText(start, end) : dayText(start)));
  return {
    ...drawn({
      title: `Berilgan va ishlatilgan kuponlar, ${title}`,
      first,
      second: "Berilgan",
      now: issued,
      before: used,
      beforeName: "Ishlatilgan",
      names,
      beforeNames: names.map(() => "Ishlatilgan"),
      labels: issued.map(({ start }) => (step === "month" ? SHORT[split(start)[1] - 1]! : shortText(start))),
      note: unfinished ? note : undefined,
      wide: 12,
      narrow: 6,
    }),
    now: "Berilgan",
    // Other days than in the figures: the drawing goes back from the last chosen day.
    range: rangeText(issued[0]!.start, issued.at(-1)!.end),
    pair: true,
  };
}

// 28,3%: a rate that is compared between promotions needs the digit after the comma.
const tenth = new Intl.NumberFormat("ru", { maximumFractionDigits: 1 });
export function rate(part: number, whole: number): string {
  if (!whole) return "–";
  const share = (part / whole) * 100;
  if (part > 0 && share < 0.1) return "<0,1%";
  return part < whole && share > 99.9 ? ">99,9%" : `${tenth.format(share)}%`;
}

// 4 of 1000 is not nothing, and 996 of 1000 is not all.
export function percent(part: number, whole: number): string {
  if (!whole) return "–";
  const share = Math.round((part / whole) * 100);
  if (share === 0 && part > 0) return "<1%";
  return share === 100 && part < whole ? ">99%" : `${share}%`;
}

// Rows with a small bar, the biggest first: [name, count][]. "whole" adds the share of each.
export function bars(rows: [string, number][], whole?: number) {
  const most = Math.max(1, ...rows.map(([, count]) => count));
  return rows.toSorted(([, a], [, b]) => b - a).map(([name, count]) => ({ name, count: number.format(count), bar: Math.round((count / most) * 100), share: whole === undefined ? undefined : percent(count, whole) }));
}

// One bar in two parts. Nothing when both are empty.
export function twoParts([first, a]: [string, number], [second, b]: [string, number]) {
  if (a + b === 0) return undefined;
  const width = Math.round((a / (a + b)) * 100);
  return { width, rest: 100 - width, start: width + 0.5, parts: [{ name: first, count: number.format(a), percent: percent(a, a + b), look: "site" }, { name: second, count: number.format(b), percent: percent(b, a + b), look: "miniapp" }] };
}
