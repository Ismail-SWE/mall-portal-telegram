import { requireDb } from "../db.js";
import { addDays, daysBetween, startOfDay, tashkentDay, tashkentHour } from "../lib/tashkentTime.js";
import { HOURLY } from "../lib/statTally.js";
import { StatDay } from "../models/index.js";

// Reads the sums for the admin panel. The panel only draws what comes out of here.

export type Channel = "site" | "miniapp" | "bot";
type Numbers = Record<string, number>;
type Named = Record<string, Numbers>;
type Record_ = { day: string; channel: Channel; lang: string; device: string; n?: Numbers; h?: Named; pages?: Numbers; bot?: Numbers; stores?: Named; categories?: Named; promotions?: Named; aims?: Numbers; pairs?: Numbers; sets?: Numbers };

export type Main = (typeof HOURLY)[number];
// change: 13 = 13% more than before. null = nothing honest can be said: the time before was empty, or it was not counted completely.
export type Card = { now: number; before: number | null; change: number | null };

export const MAX_DAYS = 400;

function add(into: Numbers, from: Numbers | undefined): void {
  for (const [name, sum] of Object.entries(from ?? {})) into[name] = (into[name] ?? 0) + sum;
}

// { gucci: { opens: 3 } } → the biggest first, with its name.
function ranked(records: Record_[], group: "stores" | "categories" | "promotions", by: string) {
  const all = new Map<string, Numbers>();
  for (const record of records) {
    for (const [id, numbers] of Object.entries(record[group] ?? {})) {
      if (!all.has(id)) all.set(id, {});
      add(all.get(id)!, numbers);
    }
  }
  return [...all].map(([id, numbers]) => ({ id, numbers })).sort((a, b) => (b.numbers[by] ?? 0) - (a.numbers[by] ?? 0) || a.id.localeCompare(b.id));
}

const split = (records: Record_[], by: "channel" | "lang" | "device", what: Main) => {
  const parts: Numbers = {};
  for (const record of records) parts[record[by]] = (parts[record[by]] ?? 0) + (record.n?.[what] ?? 0);
  return parts;
};

// The days "from" to "to", both included, compared with the same number of days before them.
// Today is not over yet: on that day only the hours that have ended are compared, with the same hours of the day before.
// "store" makes the days about the openings of one store. "together" reads what was chosen together: it is large, so only on demand, and the whole sets only for "sets".
type Question = { from: string; to: string; channel?: Channel; store?: string; together?: "pairs" | "sets"; now?: Date };
export async function readStats({ from, to, channel, store, together, now = new Date() }: Question) {
  const days = daysBetween(startOfDay(from), startOfDay(to)) + 1;
  if (days < 1 || days > MAX_DAYS) throw new RangeError("Wrong days");
  await requireDb();

  const today = tashkentDay(now);
  const beforeFrom = addDays(from, -days);
  const beforeTo = addDays(from, -1);
  const only = channel ? { channel } : {};
  // The last day of the period is still going on.
  const open = to === today;
  const hour = tashkentHour(now);

  const [records, earlier, oldest, counted] = await Promise.all([
    StatDay.find({ day: { $gte: from, $lte: to }, ...only }).select([...(together ? [] : ["-pairs"]), ...(together === "sets" ? [] : ["-sets"]), ...(open ? [] : ["-h"])].join(" ")).lean<Record_[]>(),
    StatDay.find({ day: { $gte: beforeFrom, $lte: beforeTo }, ...only }).select(`day n${open ? " h" : ""}${store ? " stores" : ""}`).lean<Record_[]>(),
    // Of all channels: a quiet channel does not mean that nothing was counted.
    StatDay.findOne().sort({ day: 1 }).select("day").lean(),
    StatDay.distinct("day", { day: { $gte: beforeFrom, $lte: to } }),
  ]);

  const total: Numbers = {};
  for (const record of records) add(total, record.n);

  // The first day of counting itself is not whole, so the time before has to begin after it.
  const since = oldest?.day ?? null;
  // A day without a single record in any channel means that nobody was counting; a comparison with it would be invented.
  const whole = days * 2 - (open ? 1 : 0);
  const comparable = since !== null && since < beforeFrom && to <= today && counted.filter((day) => !open || day !== today).length === whole;

  // The part of the last day that can be compared: "until 17:00".
  const upTo = (list: Record_[], lastDay: string, name: Main) =>
    list.reduce((sum, { day, n, h }) => {
      if (!open || day !== lastDay) return sum + (n?.[name] ?? 0);
      for (let at = 0; at < hour; at++) sum += h?.[at]?.[name] ?? 0;
      return sum;
    }, 0);

  const cards = Object.fromEntries(
    HOURLY.map((name): [Main, Card] => {
      const card = { now: total[name] ?? 0, before: null, change: null };
      // One day, and its first hour is not over: there is nothing to compare yet.
      if (!comparable || (open && days === 1 && hour === 0)) return [name, card];
      const before = upTo(earlier, beforeTo, name);
      const change = before === 0 ? null : Math.round(((upTo(records, to, name) - before) / before) * 100);
      return [name, { ...card, before, change }];
    }),
  ) as Record<Main, Card>;

  // A chat with the bot has no visits.
  const measure: Main = channel === "bot" ? "botAnswers" : "visits";
  const countOf = ({ n, stores }: Record_) => (store ? stores?.[store]?.opens : n?.[measure]) ?? 0;
  // null: that day nobody was counting, which is not the same as a day without visitors. Today may still be waiting for its first one.
  const countedDays = new Set([...counted, today]);
  const perDay = (list: Record_[], first: string) =>
    Array.from({ length: days }, (_, index) => {
      const day = addDays(first, index);
      const count = since === null || day < since || !countedDays.has(day) ? null : list.filter((record) => record.day === day).reduce((sum, record) => sum + countOf(record), 0);
      return { day, count };
    });

  const [bot, pages, aims, pairs, sets]: Numbers[] = [{}, {}, {}, {}, {}];
  for (const record of records) {
    add(bot!, record.bot);
    add(pages!, record.pages);
    add(aims!, record.aims);
    add(pairs!, record.pairs);
    add(sets!, record.sets);
  }

  return {
    // null: nothing was ever counted. The panel says so instead of showing zeros as if they were results.
    since,
    // Something was counted in these days.
    any: records.length > 0,
    // 17 = today was compared until 17:00.
    comparedUntil: open && comparable ? hour : null,
    cards,
    total,
    days: perDay(records, from),
    daysBefore: comparable ? perDay(earlier, beforeFrom) : null,
    stores: ranked(records, "stores", "opens"),
    categories: ranked(records, "categories", "opens"),
    promotions: ranked(records, "promotions", "seen"),
    channels: split(records, "channel", "visits"),
    devices: split(records.filter((record) => record.channel !== "bot"), "device", "visits"),
    languages: split(records, "lang", measure),
    pages: pages!,
    bot: bot!,
    aims: aims!,
    // { "dior+gucci": 7 }
    pairs: pairs!,
    sets: sets!,
  };
}

// Was this store ever counted? The name comes from an address, so its form is checked before (analyticsTabs.ts).
export const wasCounted = async (store: string) => Boolean(await StatDay.exists({ [`stores.${store}`]: { $exists: true } }));

export type Step = "hour" | "day" | "week" | "month";
// How many points a chart has, except for the 24 hours of a day.
const POINTS = { day: 30, week: 12, month: 12 };

const monday = (day: string) => addDays(day, -((new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7));
const monthStart = (day: string, back = 0) => {
  const [year, month] = day.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(year, month - 1 - back, 1)).toISOString().slice(0, 10);
};

// Where each step begins, and the last day of the last one.
export function stepStarts(to: string, step: Step, now: Date) {
  const today = tashkentDay(now);
  // A week and a month are shown to their end.
  const whole = step === "week" ? addDays(monday(to), 6) : step === "month" ? addDays(monthStart(to, -1), -1) : to;
  const last = whole < today ? whole : today;
  const count = step === "hour" ? 0 : POINTS[step];
  const starts = Array.from({ length: count }, (_, index) => {
    const back = count - 1 - index;
    return step === "week" ? addDays(monday(last), -7 * back) : step === "month" ? monthStart(last, back) : addDays(last, -back);
  });
  return { today, last, starts };
}

// One main number in steps, up to the day "to". An hour: that day, with the day before it. A longer step has its own, longer time:
// one point for a chosen week would say nothing. count: null = nobody was counting then, or it has not come yet.
export async function readSteps({ to, step, what, channel, now = new Date() }: { to: string; step: Step; what: Main; channel?: Channel; now?: Date }) {
  await requireDb();
  const { today, last, starts } = stepStarts(to, step, now);
  const first = starts[0] ?? addDays(last, -1);

  const [records, oldest, counted] = await Promise.all([
    StatDay.find({ day: { $gte: first, $lte: last }, ...(channel && { channel }) }).select(`day n.${what}${step === "hour" ? " h" : ""}`).lean<Record_[]>(),
    StatDay.findOne().sort({ day: 1 }).select("day").lean(),
    StatDay.distinct("day", { day: { $gte: first, $lte: last } }),
  ]);
  const since = oldest?.day;
  const countedDays = new Set<string>(counted);
  if (since && since <= today && last === today) countedDays.add(today);

  if (step === "hour") {
    const hours = (day: string) => {
      const own = records.filter((record) => record.day === day);
      // On the first day the counting began in the middle of it.
      const begun = day === since ? Math.min(24, ...own.flatMap(({ h }) => Object.keys(h ?? {}).map(Number))) : 0;
      return Array.from({ length: 24 }, (_, hour) => ({
        start: day,
        hour,
        coming: day === today && hour > tashkentHour(now),
        count: !countedDays.has(day) || hour < begun || (day === today && hour > tashkentHour(now)) ? null : own.reduce((sum, { h }) => sum + (h?.[hour]?.[what] ?? 0), 0),
      }));
    };
    return { points: hours(last), before: countedDays.has(first) ? hours(first) : null, unfinished: last === today, since: undefined };
  }

  const points = starts.map((start, index) => {
    const next = starts[index + 1] ?? addDays(last, 1);
    const within = (day: string) => day >= start && day < next;
    const any = [...countedDays].some(within);
    return { start, end: addDays(next, -1), count: any ? records.reduce((sum, { day, n }) => sum + (within(day) ? (n?.[what] ?? 0) : 0), 0) : null };
  });
  // The counting began in the middle of this step, so its sum is smaller than it should be.
  const partly = points.find(({ start, end }) => since !== undefined && start < since && since <= end);
  return { points, before: null, unfinished: last === today, since: partly && since };
}
