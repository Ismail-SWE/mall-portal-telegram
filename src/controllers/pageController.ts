import type { RequestHandler } from "express";
import { smartSearchOn } from "../config/env.js";
import { FOR_YOU } from "../lib/features.js";
import { AIMS } from "../lib/forYou.js";
import { fresh } from "../lib/version.js";
import type { Lang, messages } from "../i18n/index.js";
import { findMall, listCategories } from "../services/mallService.js";
import { withCoupons } from "../services/couponService.js";
import { findActivePromotions } from "../services/promotionService.js";
import { searchStores } from "../services/searchService.js";
import { MAX_QUERY } from "../validators/searchQuery.js";
import { categoryIcon, mallView, promotionCard, storeCards } from "./present.js";

const HOME_PROMOTIONS = 8;
const HOME_STORES = 8;
// What the store carousel shows first. The third card stands in the middle (data-start in home.hbs), so the calm pictures open the page.
const OPENING_STORES = ["dior", "blackberry", "starbucks", "gucci"];
// The picture of a category in the question about interests: the one of this store, or of any store of the category.
const CATEGORY_STORES = ["tom-ford", "max-mara", "mothercare", "ecco", "dior", "godiva"];
const MALL_PICTURE = "/img/3d/mall.webp";
// The same building from a moving camera, then shops inside a mall. The first frame is MALL_PICTURE, so the change is not visible.
const MALL_VIDEO = "/video/mall.mp4";
// The same film for phones: half the size, 720 pixels wide.
const MALL_VIDEO_SMALL = "/video/mall-small.mp4";

const AIM_ICONS = { shopping: "stores", discounts: "promotions", gifts: "gifts", explore: "map" };

export const showHome: RequestHandler = async (_req, res) => {
  const lang = res.locals.lang as Lang;
  const t = res.locals.t as (typeof messages)["uz"];
  const [mall, categories, promotions, stores] = await Promise.all([
    findMall(),
    listCategories(),
    findActivePromotions(),
    searchStores({ q: "", lang }),
  ]);
  const opening = OPENING_STORES.flatMap((slug) => stores.find((store) => store.slug === slug) ?? []);
  const others = storeCards(stores.filter((store) => !opening.includes(store)), promotions, lang);
  // Stores with a promotion get a place first, but the chosen ones stand in the order of the alphabet.
  const chosen = new Set([...others].sort((a, b) => Number(Boolean(b.promotion)) - Number(Boolean(a.promotion))).slice(0, HOME_STORES - opening.length));

  const heroImageUrl = mall?.heroImageUrl ?? MALL_PICTURE;
  const coupons = await withCoupons(promotions);

  // An event of the mall itself stands in the middle: a promotion of a shop would look like the store cards above it.
  const shown = promotions.slice(0, HOME_PROMOTIONS);
  const event = shown.findIndex((promotion) => promotion.type === "mall" && !promotion.discountPercent);

  // A category without an open store is not asked about: nothing could be shown for it.
  const asked = categories.flatMap(({ slug, name }) => {
    const own = stores.filter((store) => store.categoryId.slug === slug);
    const picture = (own.find((store) => store.imageUrl && CATEGORY_STORES.includes(store.slug)) ?? own.find((store) => store.imageUrl))?.imageUrl;
    return own.length > 0 ? [{ slug, name: name[lang], icon: categoryIcon(slug), imageUrl: picture && fresh(picture) }] : [];
  });

  res.render("home", {
    title: t.home.title,
    questions: FOR_YOU && asked.length > 0 && {
      aims: AIMS.map((aim) => ({ aim, name: t.forYou.aims[aim], short: t.forYou.shortAims[aim], icon: AIM_ICONS[aim] })),
      categories: asked,
      first: t.forYou.question.replace("{n}", "1"),
      second: t.forYou.question.replace("{n}", "2"),
    },
    maxQuery: MAX_QUERY,
    smart: smartSearchOn(),
    heroImageUrl: fresh(heroImageUrl),
    // A mall with its own picture must not get the video of our building.
    heroVideoUrl: heroImageUrl === MALL_PICTURE ? fresh(MALL_VIDEO) : "",
    heroVideoSmallUrl: fresh(MALL_VIDEO_SMALL),
    mall: mall && mallView(mall, lang),
    categories: categories.map((category) => ({ slug: category.slug, icon: categoryIcon(category.slug), name: category.name[lang] })),
    stores: [...storeCards(opening, promotions, lang), ...others.filter((card) => chosen.has(card))],
    promotions: shown.map((promotion) => promotionCard(promotion, lang, coupons)),
    // Without such an event the second card, so that there is one on each side of it.
    firstPromotion: event === -1 ? 1 : event,
  });
};

export const showPromotions: RequestHandler = async (_req, res) => {
  const lang = res.locals.lang as Lang;
  const t = res.locals.t as (typeof messages)["uz"];
  const promotions = await findActivePromotions();
  const coupons = await withCoupons(promotions);
  const ofType = (type: string) =>
    promotions.filter((promotion) => promotion.type === type).map((promotion) => promotionCard(promotion, lang, coupons));

  res.render("promotions", {
    title: `${t.promotions.title} | ${t.site.name}`,
    description: t.promotions.description,
    mallPromotions: ofType("mall"),
    storePromotions: ofType("store"),
    empty: promotions.length === 0,
    withCoupons: coupons.size > 0,
  });
};

// Texts only; the address of the bot comes from the mall settings (mallTelegram.ts).
export const showHelp: RequestHandler = (req, res) => {
  const t = res.locals.t as (typeof messages)["uz"];
  // The second part is about the map.
  const parts = t.help.parts.map((part, index) => (index === 1 && req.app.locals.qrNav ? { ...part, steps: [...part.steps, t.qr.help] } : part));
  res.render("help", { title: `${t.help.title} | ${t.site.name}`, description: t.help.description, parts });
};

export const showAbout: RequestHandler = async (_req, res) => {
  const lang = res.locals.lang as Lang;
  const t = res.locals.t as (typeof messages)["uz"];
  const mall = await findMall();
  res.render("about", {
    title: `${t.about.title} | ${t.site.name}`,
    description: mall?.about[lang],
    heroImageUrl: fresh(mall?.heroImageUrl ?? MALL_PICTURE),
    mall: mall && mallView(mall, lang),
  });
};
