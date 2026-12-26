import type { RequestHandler } from "express";
import { statsOn } from "../../config/env.js";
import { lineChart } from "../../lib/lineChart.js";
import { readCookie } from "../../lib/readCookie.js";
import type { BotAction } from "../../lib/statTally.js";
import { addDays, daysBetween, startOfDay, tashkentDay } from "../../lib/tashkentTime.js";
import { NO_STATS } from "../../middleware/stats.js";
import { readStores } from "../../services/contentService.js";
import { type Channel, type Main, MAX_DAYS, readStats } from "../../services/statsReport.js";
import { statsView } from "../../validators/adminLists.js";
import { rememberChoice } from "../statsController.js";
import { address } from "./lists.js";

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const SHORT = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];
const PERIODS = [["today", "Bugun"], ["7", "7 kun"], ["30", "30 kun"], ["dates", "Sana"]] as const;
const CHANNELS = { "": "Hammasi", site: "Sayt", miniapp: "Mini App", bot: "Bot" };
const CARDS: Record<Main, string> = {
  visits: "Tashriflar",
  views: "Sahifa ko'rishlar",
  searches: "Qidiruvlar",
  storeOpens: "Do'kon ochishlar",
  contacts: "Aloqa bosishlar",
  routes: "Marshrutlar",
  botAnswers: "Bot javoblari",
};
const BOT: Record<BotAction, string> = {
  start: "Botni boshlash", menu: "Menyu", find: "Do'kon topish", promotions: "Aksiyalar", map: "Xarita", about: "Biz haqimizda", visit: "Manzil va ish vaqti",
  contact: "Bog'lanish", language: "Til", help: "Qo'llanma", category: "Kategoriya", store: "Do'kon", search: "Qidiruv", journey: "Shopping Journey",
};
const TOP_STORES = 5;
// Below this a percentage says more than the numbers know: 1 → 2 would be "100% more".
const FEW = 20;

const number = new Intl.NumberFormat("ru");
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

export const showAnalytics: RequestHandler = async (req, res) => {
  const now = new Date();
  const today = tashkentDay(now);
  const view = statsView.parse(req.query);
  const { problem, from, to } = daysOf(view, today, "from" in req.query || "to" in req.query);
  const { channel } = view;
  const [stats, stores] = await Promise.all([readStats({ from, to, channel, now }), readStores()]);

  const days = stats.days.length;
  const before = view.period === "today" || (days === 1 && to === today) ? "kechagi" : days === 1 ? "oldingi kun" : `oldingi ${days} kun`;
  const chosenDates = view.period === "dates" ? { from, to } : {};
  const link = (more: object) => `/admin/analytics?${address({ period: view.period, channel, ...chosenDates, ...more })}`;

  const cards = (channel === "bot" ? (["botAnswers", "searches", "storeOpens"] as const) : (["visits", "views", "searches", "storeOpens", "contacts", "routes"] as const)).map((name) => {
    const { now: count, before: earlier, change } = stats.cards[name];
    const few = earlier !== null && earlier < FEW;
    return {
      name: CARDS[name],
      number: number.format(count),
      change: earlier !== null && !few && change ? { up: change > 0, percent: `${number.format(Math.abs(change))}%`, text: `${before}dan ${change > 0 ? "ko'p" : "kam"}` } : undefined,
      plain: earlier === null ? undefined : few ? `${before === "kechagi" ? "kecha" : before}: ${earlier} ta` : change === 0 ? `${before} bilan deyarli teng` : undefined,
    };
  });

  const names = new Map(stores.map((store) => [store.slug, store.name.uz]));
  const most = Math.max(1, ...stats.stores.map(({ numbers }) => numbers.opens ?? 0));
  const rows = stats.stores
    // A store that was deleted meanwhile keeps its old address as a name.
    .map(({ id, numbers }) => ({ name: names.get(id) ?? id, opens: numbers.opens ?? 0, routes: numbers.routes ?? 0, contacts: numbers.contacts ?? 0, bar: Math.round(((numbers.opens ?? 0) / most) * 100) }))
    .filter(({ opens, routes, contacts }) => opens + routes + contacts > 0);

  const [site, miniapp] = [stats.channels.site ?? 0, stats.channels.miniapp ?? 0];
  const share = site + miniapp ? Math.round((site / (site + miniapp)) * 100) : undefined;
  const [searches, empty] = [stats.total.searches ?? 0, stats.total.searchesEmpty ?? 0];

  const drawing = { now: stats.days, before: stats.daysBefore, labels: stats.days.map(({ day }) => shortText(day)), unfinished: to === today };
  const chart = days > 1 && {
    title: channel === "bot" ? "Bot javoblari, kunma-kun" : "Tashriflar, kunma-kun",
    before: stats.daysBefore && `Oldingi ${days} kun`,
    unfinished: drawing.unfinished,
    // A drawing that only shrinks has letters too small to read on a phone.
    shapes: [lineChart({ ...drawing, width: 1000, height: 270, names: 8 }), lineChart({ ...drawing, width: 340, height: 220, names: 4 })].map((shape, index) => ({
      ...shape,
      size: index === 0 ? "wide" : "narrow",
      strips: shape.strips.map((strip, at) => ({ ...strip, title: dayTitle(stats, at) })),
    })),
    rows: stats.days.map(({ day, count }, index) => ({ day: dayText(day), count: count ?? "–", before: stats.daysBefore?.[index]?.count ?? "–" })).reverse(),
  };

  res.render("admin/analytics", {
    layout: "admin",
    title: "Analitika",
    section: { analytics: true },
    when: from === to && to === today ? `Bugun, ${clock.format(now)} gacha` : rangeText(from, to),
    periods: PERIODS.map(([period, name]) => ({ name, selected: period === view.period, url: `/admin/analytics?${address({ period, channel })}` })),
    channels: Object.entries(CHANNELS).map(([value, name]) => ({ name, selected: value === (channel ?? ""), url: link({ channel: value }) })),
    dates: view.period === "dates" && { from, to, today, problem, channel },
    off: !statsOn(),
    // The first day is told only when the chosen days reach behind it.
    since: stats.since && stats.since > from ? `${dayText(stats.since)}, ${split(stats.since)[0]}` : undefined,
    never: stats.since === null,
    any: stats.any,
    cards,
    comparison: comparison(stats),
    chart,
    stores: { top: rows.slice(0, TOP_STORES), rest: rows.slice(TOP_STORES), total: rows.length },
    share: channel || share === undefined ? undefined : { site: share, miniapp: 100 - share, start: share + 0.5 },
    empty: searches ? { percent: `${Math.round((empty / searches) * 100)}%`, text: `${number.format(searches)} ta qidiruvdan ${number.format(empty)} tasi. Qidirilgan matn saqlanmaydi.` } : undefined,
    botAnswers: channel ? undefined : number.format(stats.total.botAnswers ?? 0),
    bot: channel === "bot" ? Object.entries(stats.bot).sort(([, a], [, b]) => b - a).map(([action, count]) => ({ name: BOT[action as BotAction] ?? action, count: number.format(count) })) : undefined,
    counted: readCookie(req, NO_STATS) !== "1",
  });
};

// What the figures are compared with, or why they are not.
function comparison({ comparedUntil: hour, days, cards }: Awaited<ReturnType<typeof readStats>>): string | undefined {
  if (hour === 0) return days.length === 1 ? "Kecha bilan solishtirish soat 01:00 dan keyin chiqadi." : "Bugun endi boshlandi: solishtirishga bugungi kun va oldingi davrning oxirgi kuni qo'shilmagan.";
  if (hour !== null) return `Bugun hali tugamagan: solishtirishda bugungi va oldingi davrning oxirgi kuni 00:00 dan ${String(hour).padStart(2, "0")}:00 gacha olingan.`;
  if (Object.values(cards).every((card) => card.before === null)) return "Tanlangan yoki oldingi davr to'liq hisoblanmagan, shuning uchun solishtirish ko'rsatilmaydi.";
}

function dayTitle({ days, daysBefore }: Awaited<ReturnType<typeof readStats>>, at: number): string {
  const [day, earlier] = [days[at]!, daysBefore?.[at]];
  return `${dayText(day.day)}: ${day.count ?? "hisoblanmagan"}${earlier ? `\n${dayText(earlier.day)}: ${earlier.count ?? "hisoblanmagan"}` : ""}`;
}

// "Do not count this browser", so that looking at our own site does not change the numbers.
export const sendBrowser: RequestHandler = (req, res) => {
  rememberChoice(res, req.body.count === "yes");
  res.redirect(303, "/admin/analytics");
};
