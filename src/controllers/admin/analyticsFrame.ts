import type { Request } from "express";
import { statsOn } from "../../config/env.js";
import { lineChart } from "../../lib/lineChart.js";
import { readCookie } from "../../lib/readCookie.js";
import { addDays, daysBetween, startOfDay, tashkentDay } from "../../lib/tashkentTime.js";
import { NO_STATS } from "../../middleware/stats.js";
import { MAX_DAYS, readStats } from "../../services/statsReport.js";
import { statsView } from "../../validators/adminLists.js";
import { address } from "./lists.js";

// What all pages of the statistics share: the chosen days and channel, the tabs, the line chart and the small bars.

export type Stats = Awaited<ReturnType<typeof readStats>>;

const HOME = "/admin/analytics";
const TABS = [[HOME, "Umumiy"], [`${HOME}/audience`, "Auditoriya"], [`${HOME}/stores`, "Do'konlar va qidiruv"], [`${HOME}/journeys`, "Journey"]] as const;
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
export async function analyticsPage(req: Request, path: string, { tab = path, store, together }: { tab?: string; store?: string; together?: boolean } = {}) {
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
    to,
    period,
    page: {
      layout: "admin",
      title: "Analitika",
      section: { analytics: true },
      path,
      tabs: TABS.map(([url, name]) => ({ name, url: link(url), selected: url === tab })),
      when: from === to && to === today ? `Bugun, ${clock.format(now)} gacha` : rangeText(from, to),
      periods: PERIODS.map(([value, name]) => ({ name, selected: value === period, url: `${path}?${address({ period: value, channel })}` })),
      channels: Object.entries(CHANNELS).map(([value, name]) => ({ name, selected: value === (channel ?? ""), url: link(path, { channel: value }) })),
      dates: period === "dates" && { from, to, today, problem, channel },
      off: !statsOn(),
      // The first day is told only when the chosen days reach behind it.
      since: stats.since && stats.since > from ? `${dayText(stats.since)}, ${split(stats.since)[0]}` : undefined,
      never: stats.since === null,
      any: stats.any,
      counted: readCookie(req, NO_STATS) !== "1",
    },
  };
}

// One line for the chosen days and one for the days before them. Nothing for a single day.
export function chartOf(stats: Stats, title: string, unfinished: boolean) {
  const days = stats.days.length;
  if (days < 2) return undefined;
  const drawing = { now: stats.days, before: stats.daysBefore, labels: stats.days.map(({ day }) => shortText(day)), unfinished };
  return {
    title,
    before: stats.daysBefore && `Oldingi ${days} kun`,
    unfinished,
    // A drawing that only shrinks has letters too small to read on a phone.
    shapes: [lineChart({ ...drawing, width: 1000, height: 270, names: 8 }), lineChart({ ...drawing, width: 340, height: 220, names: 4 })].map((shape, index) => ({
      ...shape,
      size: index === 0 ? "wide" : "narrow",
      strips: shape.strips.map((strip, at) => ({ ...strip, title: dayTitle(stats, at) })),
    })),
    rows: stats.days.map(({ day, count }, index) => ({ day: dayText(day), count: count ?? "–", before: stats.daysBefore?.[index]?.count ?? "–" })).reverse(),
  };
}

function dayTitle({ days, daysBefore }: Stats, at: number): string {
  const [day, earlier] = [days[at]!, daysBefore?.[at]];
  return `${dayText(day.day)}: ${day.count ?? "hisoblanmagan"}${earlier ? `\n${dayText(earlier.day)}: ${earlier.count ?? "hisoblanmagan"}` : ""}`;
}

export const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "–");

// Rows with a small bar, the biggest first: [name, count][]. "whole" adds the share of each.
export function bars(rows: [string, number][], whole?: number) {
  const most = Math.max(1, ...rows.map(([, count]) => count));
  return rows.toSorted(([, a], [, b]) => b - a).map(([name, count]) => ({ name, count: number.format(count), bar: Math.round((count / most) * 100), share: whole === undefined ? undefined : percent(count, whole) }));
}

// One bar in two parts. Nothing when both are empty.
export function twoParts([first, a]: [string, number], [second, b]: [string, number]) {
  if (a + b === 0) return undefined;
  const width = Math.round((a / (a + b)) * 100);
  return { width, rest: 100 - width, start: width + 0.5, parts: [{ name: first, count: number.format(a), percent: width, look: "site" }, { name: second, count: number.format(b), percent: 100 - width, look: "miniapp" }] };
}
