import type { RequestHandler } from "express";
import type { Lang, messages } from "../i18n/index.js";
import { statsOn } from "../config/env.js";
import { HttpError } from "../lib/httpError.js";
import { findMall, listCategories, listFloors } from "../services/mallService.js";
import { withCoupons } from "../services/couponService.js";
import { findActivePromotions } from "../services/promotionService.js";
import { meaningOf, searchStores } from "../services/searchService.js";
import { findActiveStore } from "../services/storeService.js";
import { MAX_QUERY, searchQuery } from "../validators/searchQuery.js";
import { categoryIcon, phoneText, promotionCard, storeCard, storeCards } from "./present.js";

// Reads the address, asks the services for data, passes plain texts of one language to the template.
export const showStores: RequestHandler = async (req, res) => {
  const lang = res.locals.lang as Lang;
  const t = res.locals.t as (typeof messages)["uz"];
  const { q, category, floor } = searchQuery.parse(req.query);
  const [stores, promotions, categories, floors] = await Promise.all([
    searchStores({ q, category, floor, lang }),
    findActivePromotions(),
    listCategories(),
    listFloors(),
  ]);

  res.render("stores", {
    title: `${t.catalog.title} | ${t.site.name}`,
    description: t.catalog.description,
    q,
    maxQuery: MAX_QUERY,
    allCategories: !category,
    allFloors: floor === undefined,
    filtered: Boolean(q || category || floor !== undefined),
    categories: categories.map((item) => ({ value: item.slug, icon: categoryIcon(item.slug), name: item.name[lang], selected: item.slug === category })),
    floors: floors.map((item) => ({ value: item.number, name: item.name[lang], selected: item.number === floor })),
    stores: storeCards(stores, promotions, lang),
    meaning: q && statsOn() && JSON.stringify(meaningOf(q, stores)),
    // An empty card that search.js copies and fills in, so the card markup exists only once.
    blankCard: { url: "/", mapUrl: "/", imageUrl: "/", name: " ", category: " ", floor: " ", promotion: "", discount: "" },
  });
};

// The same search as the catalogue page, as JSON for public/js/search.js.
export const searchApi: RequestHandler = async (req, res) => {
  const { q, category, floor, lang } = searchQuery.parse(req.query);
  const [stores, promotions] = await Promise.all([searchStores({ q, category, floor, lang }), findActivePromotions()]);
  res.set("Cache-Control", "no-store").json({ stores: storeCards(stores, promotions, lang), ...(q && statsOn() && { meaning: meaningOf(q, stores) }) });
};

export const showStore: RequestHandler<{ slug: string }> = async (req, res) => {
  const store = await findActiveStore(req.params.slug);
  if (!store) throw new HttpError(404, "Store not found");

  const lang = res.locals.lang as Lang;
  const t = res.locals.t as (typeof messages)["uz"];
  const [promotions, mall] = await Promise.all([
    findActivePromotions({ storeId: store._id }),
    // A store without its own hours is open when the mall is.
    store.workingHours ? null : findMall(),
  ]);

  const coupons = await withCoupons(promotions);

  res.render("store", {
    withCoupons: coupons.size > 0,
    title: `${store.name[lang]} | ${t.site.name}`,
    description: store.description[lang],
    store: storeCard(store, lang, promotions[0]),
    categoryIcon: categoryIcon(store.categoryId.slug),
    categorySlug: store.categoryId.slug,
    floorNumber: store.floorId.number,
    workingHours: (store.workingHours ?? mall?.workingHours)?.[lang],
    phone: store.phone,
    phoneText: phoneText(store.phone),
    telegramUrl: store.telegramUrl,
    promotions: promotions.map((promotion) => ({ ...promotionCard(promotion, lang, coupons), store: undefined })),
  });
};
