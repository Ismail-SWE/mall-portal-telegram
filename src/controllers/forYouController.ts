import type { RequestHandler } from "express";
import type { Lang, messages } from "../i18n/index.js";
import { JOURNEY } from "../lib/features.js";
import { recommend } from "../lib/forYou.js";
import { isOnPlan, planJourney, type Stop } from "../lib/journeyPlan.js";
import { daysBetween } from "../lib/tashkentTime.js";
import { listCategories, listFloorPlans } from "../services/mallService.js";
import { withCoupons } from "../services/couponService.js";
import { findActivePromotions } from "../services/promotionService.js";
import { searchStores } from "../services/searchService.js";
import { forYouQuery } from "../validators/searchQuery.js";
import { promotionCard, storeCards } from "./present.js";

type StoreRecord = Awaited<ReturnType<typeof searchStores>>[number];

// The section "For you" of the home page, without the page around it: public/js/for-you.js puts it there. The answers are in the
// address and nowhere else, so everybody with the same answers gets the same kept copy, and nothing in it is about one person.
export const showForYou: RequestHandler = async (req, res) => {
  const lang = res.locals.lang as Lang;
  const t = res.locals.t as (typeof messages)["uz"];
  const { aim, categories: chosen } = forYouQuery.parse(req.query);

  const [stores, promotions, categories, floors] = await Promise.all([searchStores({ q: "", lang }), findActivePromotions(), listCategories(), listFloorPlans()]);
  const onOffer = new Set(promotions.flatMap(({ storeId }) => storeId?.slug ?? []));
  const found = recommend({ aim, chosen, categories: categories.map(({ slug }) => slug), stores, onOffer, day: daysBetween(new Date(0), new Date()) });

  const shown = new Set(found.stores.map(({ slug }) => slug));
  const categoryOf = new Map(stores.map((store) => [store.slug, store.categoryId.slug]));
  // First a promotion with a percentage for those who look for discounts, for the others one of the stores above it.
  const later = (promotion: (typeof promotions)[number]) => Number(aim === "discounts" ? !promotion.discountPercent : !shown.has(promotion.storeId!.slug));
  // One with a coupon goes before the others, but who looks for discounts still sees a percentage first.
  const coupons = await withCoupons(promotions);
  const without = ({ _id }: (typeof promotions)[number]) => Number(!coupons.has(String(_id)));
  const fitting = promotions
    .filter(({ storeId }) => storeId && found.categories.includes(categoryOf.get(storeId.slug) ?? ""))
    .sort((a, b) => (aim === "discounts" ? later(a) - later(b) || without(a) - without(b) : without(a) - without(b) || later(a) - later(b)));
  // A promotion of the mall itself is for everybody.
  const deals = (fitting.length > 0 ? fitting : promotions.filter(({ type }) => type === "mall")).slice(0, aim === "discounts" ? 3 : 1);

  res.set("X-Robots-Tag", "noindex").render("for-you", {
    layout: false,
    stores: storeCards(found.stores, promotions, lang, coupons),
    deals: deals.map((promotion) => {
      const card = promotionCard(promotion, lang, coupons);
      return { ...card, url: card.store?.url ?? `/${lang}/promotions`, from: card.store ? t.forYou.deal.replace("{store}", () => card.store!.name) : t.forYou.mallDeal };
    }),
    several: deals.length > 1,
    way: JOURNEY && wayThrough(found.stores),
  });

  // Shopping Journey through the same stores, from the entrance with the shorter way.
  function wayThrough(chosenStores: StoreRecord[]) {
    const stops = chosenStores.flatMap((store): Stop[] => {
      const floor = floors.find(({ number }) => number === store.floorId.number)?.svgKey;
      const stop = floor && { slug: store.slug, zoneId: store.zoneId, floor };
      return stop && isOnPlan(stop) ? [stop] : [];
    });
    if (stops.length < 2) return null;
    const plans = ([0, 1] as const).map((side) => planJourney(stops, side));
    const from = plans[1]!.length < plans[0]!.length ? 2 : 1;
    const order = plans[from - 1]!.order.map(({ slug }) => chosenStores.find((store) => store.slug === slug)!);
    return {
      title: t.forYou.way.replace("{n}", String(order.length)),
      url: `/${lang}/journey?stores=${order.map(({ slug }) => slug).join(",")}&from=${from}&suggested=1`,
      stops: order.map((store, index) => ({ number: index + 1, name: store.name[lang], floor: store.floorId.name[lang] })),
    };
  }
};
