import type { RequestHandler } from "express";
import { couponsMode } from "../../config/env.js";
import { readCategories, readPromotions, readStores } from "../../services/contentService.js";
import { type CouponNumbers, readCampaigns, readCoupons, readCouponSteps, total } from "../../services/couponReport.js";
import { statPromotions } from "../../validators/adminLists.js";
import { analyticsPage, bars, couponSteps, number, rate, STEPS } from "./analyticsFrame.js";
import { address, column, options, sorted } from "./lists.js";

// Promotions and their coupons: from the view to the till. Views come from the sums of the day, coupons from their own records.

const PATH = "/admin/analytics/promotions";
const MALL = "mall";
const TOP = 10;
const COLUMNS = { name: "Aksiya", seen: "Ko'rilgan", opened: "Ochilgan", issued: "Berilgan", used: "Ishlatilgan", rate: "Darajasi" };
type Column = keyof typeof COLUMNS;
const EMPTY = total([]);

type Row = { id: string; name: string; owner: string; store?: string; category?: string; seen: number; opened: number; coupons: CouponNumbers; shown: boolean };

export const showPromotionStats: RequestHandler = async (req, res) => {
  const { sort, by, ...asked } = statPromotions.parse(req.query);
  const [stores, categories, promotions, campaigns] = await Promise.all([readStores(), readCategories(), readPromotions(), readCampaigns()]);
  // A name that does not exist (any more) is not a filter: an empty page would look like a result.
  const chosen = {
    store: asked.store === MALL || stores.some(({ slug }) => slug === asked.store) ? asked.store : undefined,
    category: categories.some(({ slug }) => slug === asked.category) ? asked.category : undefined,
  };

  const now = new Date();
  const storeOf = new Map(stores.map((store) => [String(store._id), store]));
  const categoryOf = new Map(categories.map(({ _id, slug }) => [String(_id), slug]));
  const place = (storeId: unknown, name?: string) => {
    const store = storeOf.get(String(storeId));
    if (!storeId) return { owner: "Butun savdo markazi", store: MALL };
    return { owner: store?.name.uz ?? name ?? "O'chirilgan do'kon", store: store?.slug, category: store && categoryOf.get(String(store.categoryId)) };
  };
  const campaignOf = new Map(campaigns.map((campaign) => [String(campaign.promotionId), campaign]));
  const known = [
    ...promotions.map(({ _id, title, storeId, isActive, startsAt, endsAt }) => ({ id: String(_id), name: title.uz, ...place(storeId), shown: isActive && startsAt <= now && endsAt > now && (!storeId || Boolean(storeOf.get(String(storeId))?.isActive)) })),
    // The promotion was deleted, also by an older version of the site; its coupons keep their own copy of the name.
    ...campaigns
      .filter(({ promotionId }) => !promotions.some(({ _id }) => _id.equals(promotionId)))
      .map(({ promotionId, title, storeId, storeName }) => ({ id: String(promotionId), name: title.uz, ...place(storeId, storeName?.uz), shown: false })),
  ];
  const one = known.find(({ id }) => id === asked.promotion);
  const kept = { ...(one ? { promotion: one.id } : chosen), by, sort };
  const { stats, channel, chosen: time, link, from, to, page } = await analyticsPage(req, PATH, { kept });

  const fits = one ? [one] : known.filter(({ store, category }) => (!chosen.store || store === chosen.store) && (!chosen.category || category === chosen.category));
  const question = { campaigns: fits.flatMap(({ id }) => campaignOf.get(id)?._id ?? []), to, channel, now };
  const [{ perCampaign, usedIn }, steps] = await Promise.all([readCoupons({ ...question, from }), readCouponSteps({ ...question, step: by })]);

  const counted = new Map(stats.promotions.map(({ id, numbers }) => [id, numbers]));
  const all = fits.map((promotion): Row => {
    const { seen = 0, opened = 0 } = counted.get(promotion.id) ?? {};
    return { ...promotion, seen, opened, coupons: perCampaign.get(String(campaignOf.get(promotion.id)?._id)) ?? EMPTY };
  });
  // Deleted together with their campaign, so nothing tells whose they were. Their views still belong to the whole.
  if (!one && !chosen.store && !chosen.category) {
    const gone = stats.promotions.filter(({ id }) => !known.some((promotion) => promotion.id === id));
    const sum = (name: "seen" | "opened") => gone.reduce((count, { numbers }) => count + (numbers[name] ?? 0), 0);
    all.push({ id: "", name: "O'chirilgan aksiyalar", owner: "Kuponsiz", seen: sum("seen"), opened: sum("opened"), coupons: EMPTY, shown: false });
  }
  // What shoppers see now belongs here with a zero too. An old one only with numbers.
  const list = all.filter(({ shown, seen, opened, coupons }) => shown || seen + opened + coupons.issued > 0);
  const coupons = total(list.map((row) => row.coupons));
  const [seen, opened] = [list.reduce((sum, row) => sum + row.seen, 0), list.reduce((sum, row) => sum + row.opened, 0)];
  const withCoupons = campaigns.length > 0 || couponsMode() !== "off";

  const keys: Record<Column, (row: Row) => string | number> = {
    name: ({ name }) => name, seen: (row) => row.seen, opened: (row) => row.opened, issued: (row) => row.coupons.issued, used: (row) => row.coupons.used,
    // Without coupons there is no rate, so such a promotion stands under one with 0%.
    rate: ({ coupons }) => (coupons.issued ? coupons.used / coupons.issued : -1),
  };
  const shownColumns = (Object.keys(COLUMNS) as Column[]).filter((key) => withCoupons || !["issued", "used", "rate"].includes(key));
  const order = shownColumns.includes(sort.replace("-", "") as Column) ? sort : "-seen";
  const params = { ...time, ...kept, sort: order };
  // Equal numbers: the one that was seen more often first.
  const rows = sorted(sorted(sorted(list, "name", keys), "-seen", keys), order, keys);

  res.render("admin/analytics-promotions", {
    ...page,
    any: stats.any || coupons.issued > 0 || steps.issued.some(({ count }) => count > 0) || steps.used.some(({ count }) => count > 0),
    none: !one && list.length === 0 && Boolean(chosen.store || chosen.category),
    one: one && { name: one.name, owner: one.owner, clear: link(PATH, { by, sort }), manage: campaignOf.has(one.id) && couponsMode() !== "off" ? `/admin/promotions/${one.id}/coupons` : undefined },
    filters: {
      kept: Object.entries({ ...time, by, sort: order }).flatMap(([name, value]) => (value ? [{ name, value }] : [])),
      stores: options({ [MALL]: "Butun savdo markazi", ...Object.fromEntries(sorted(stores, "name", { name: ({ name }) => name.uz }).map(({ slug, name }) => [slug, name.uz])) }, chosen.store),
      categories: options(Object.fromEntries(categories.map(({ slug, name }) => [slug, name.uz])), chosen.category),
      clear: !one && (chosen.store || chosen.category) ? link(PATH, { by, sort }) : undefined,
    },
    withCoupons,
    figures: [
      { name: "Berilgan", number: number.format(coupons.issued) },
      { name: "Ishlatilgan", number: number.format(coupons.used) },
      { name: "Foydalanish darajasi", number: rate(coupons.used, coupons.issued), plain: coupons.issued ? "Ishlatilgan / berilgan" : undefined },
      { name: "Faol", number: number.format(coupons.active) },
      { name: "Muddati tugagan", number: number.format(coupons.expired) },
      { name: "Bekor qilingan", number: number.format(coupons.cancelled) },
    ],
    funnel: funnel([seen, opened, coupons.countedIssued, coupons.countedUsed], withCoupons, Boolean(channel)),
    refused: coupons.issued - coupons.countedIssued,
    channel,
    chart: withCoupons && {
      ...couponSteps(steps, by),
      id: "dynamics",
      steps: (["day", "week", "month"] as const).map((step) => ({ name: STEPS[step].name, selected: step === by, url: `${link(PATH, { ...kept, by: step })}#dynamics` })),
    },
    shops: bars([...usedIn].map(([id, count]) => [storeOf.get(id)?.name.uz ?? "O'chirilgan do'kon", count]), coupons.used).slice(0, TOP),
    columns: Object.fromEntries(shownColumns.map((key) => [key, key !== "name" && order.replace("-", "") !== key ? { ...column(params, key, COLUMNS[key]), url: `?${address({ ...params, sort: `-${key}` })}` } : column(params, key, COLUMNS[key])])),
    rows: rows.map(({ id, name, owner, seen, opened, coupons }) => ({
      name, owner, url: id && link(PATH, { promotion: id, by, sort }),
      seen: number.format(seen), opened: number.format(opened), issued: number.format(coupons.issued), used: number.format(coupons.used), rate: rate(coupons.used, coupons.issued),
    })),
  });
};

const STAGES = [["Aksiya ko'rildi", "necha marta"], ["Aksiya ochildi", "necha marta"], ["Kupon olindi", "necha dona"], ["Kassada ishlatildi", "necha dona"]] as const;

// A share of the step before. Not for one channel alone: who presses the button on the site gets the coupon in the bot, so there the steps
// are not the way of the same people. And not over 100%: a coupon can be asked for without a counted view, by a link that somebody sent.
function funnel(counts: number[], withCoupons: boolean, oneChannel: boolean) {
  const most = Math.max(1, ...counts);
  return STAGES.slice(0, withCoupons ? 4 : 2).map(([name, unit], index) => {
    const [count, before] = [counts[index]!, counts[index - 1]];
    const whole = index === 3 || !oneChannel ? before : undefined;
    return { name, unit, count: number.format(count), bar: Math.round((count / most) * 1000) / 10, share: whole && count <= whole ? rate(count, whole) : undefined };
  });
}
