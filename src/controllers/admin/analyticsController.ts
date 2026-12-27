import type { RequestHandler } from "express";
import type { BotAction } from "../../lib/statTally.js";
import { readStores } from "../../services/contentService.js";
import { type Main, readSteps } from "../../services/statsReport.js";
import { statStep } from "../../validators/adminLists.js";
import { rememberChoice } from "../statsController.js";
import { analyticsPage, chartOf, number, percent, type Stats, STEPS, stepsOf, twoParts } from "./analyticsFrame.js";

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
  contact: "Bog'lanish", language: "Til", help: "Qo'llanma", category: "Kategoriya", store: "Do'kon", search: "Qidiruv", journey: "Shopping Journey", coupons: "Kuponlar",
};
const TOP_STORES = 5;
// Below this a percentage says more than the numbers know: 1 → 2 would be "100% more".
const FEW = 20;

export const showAnalytics: RequestHandler = async (req, res) => {
  const { by } = statStep.parse(req.query);
  const [{ stats, channel, link, today, to, period, page }, stores] = await Promise.all([analyticsPage(req, "/admin/analytics", { kept: { by } }), readStores()]);
  const steps = await readSteps({ to, step: by, channel, what: channel === "bot" ? "botAnswers" : "views" });
  const days = stats.days.length;
  const before = period === "today" || (days === 1 && to === today) ? "kechagi" : days === 1 ? "oldingi kun" : `oldingi ${days} kun`;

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

  const [searches, empty] = [stats.total.searches ?? 0, stats.total.searchesEmpty ?? 0];

  res.render("admin/analytics", {
    ...page,
    cards,
    comparison: comparison(stats),
    views: {
      ...stepsOf(steps, by, channel === "bot" ? "Bot javoblari" : "Sahifa ko'rishlar"),
      id: "views",
      steps: Object.entries(STEPS).map(([step, { name }]) => ({ name, selected: step === by, url: `${link("/admin/analytics", { by: step })}#views` })),
    },
    chart: chartOf(stats, channel === "bot" ? "Bot javoblari, kunma-kun" : "Tashriflar, kunma-kun", to === today),
    stores: rows.slice(0, TOP_STORES),
    allStores: link("/admin/analytics/stores"),
    share: channel ? undefined : twoParts(["Sayt", stats.channels.site ?? 0], ["Mini App", stats.channels.miniapp ?? 0]),
    empty: searches ? { percent: percent(empty, searches), text: `${number.format(searches)} ta qidiruvdan ${number.format(empty)} tasi. Qidirilgan matn saqlanmaydi.` } : undefined,
    botAnswers: channel ? undefined : number.format(stats.total.botAnswers ?? 0),
    bot: channel === "bot" ? Object.entries(stats.bot).sort(([, a], [, b]) => b - a).map(([action, count]) => ({ name: BOT[action as BotAction] ?? action, count: number.format(count) })) : undefined,
  });
};

// What the figures are compared with, or why they are not.
function comparison({ comparedUntil: hour, days, cards }: Stats): string | undefined {
  if (hour === 0) return days.length === 1 ? "Kecha bilan solishtirish soat 01:00 dan keyin chiqadi." : "Bugun endi boshlandi: solishtirishga bugungi kun va oldingi davrning oxirgi kuni qo'shilmagan.";
  if (hour !== null) return `Bugun hali tugamagan: solishtirishda bugungi va oldingi davrning oxirgi kuni 00:00 dan ${String(hour).padStart(2, "0")}:00 gacha olingan.`;
  if (Object.values(cards).every((card) => card.before === null)) return "Tanlangan yoki oldingi davr to'liq hisoblanmagan, shuning uchun solishtirish ko'rsatilmaydi.";
}

// "Do not count this browser", so that looking at our own site does not change the numbers.
export const sendBrowser: RequestHandler = (req, res) => {
  rememberChoice(res, req.body.count === "yes");
  res.redirect(303, "/admin/analytics");
};
