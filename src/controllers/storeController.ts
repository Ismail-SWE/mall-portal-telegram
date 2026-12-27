import type { RequestHandler } from "express";
import { type Lang, messages } from "../i18n/index.js";
import { smartSearchOn, statsOn } from "../config/env.js";
import { HttpError } from "../lib/httpError.js";
import { findMall, listCategories, listFloors } from "../services/mallService.js";
import { withCoupons } from "../services/couponService.js";
import { findActivePromotions } from "../services/promotionService.js";
import { findStores, type Found, meaningOfFound } from "../services/smartSearch.js";
import { findActiveStore } from "../services/storeService.js";
import { MAX_QUERY, searchQuery } from "../validators/searchQuery.js";
import { categoryIcon, phoneText, promotionCard, storeCard, storeCards } from "./present.js";

// "Did you mean ...": the word, the address that searches for it, and the stores to look at when we are not sure.
function guessView({ guess, maybe }: Found, promotions: Awaited<ReturnType<typeof findActivePromotions>>, lang: Lang) {
  if (!guess) return undefined;
  const { maybe: ask, synonym, note, noteMaybe } = messages[lang].catalog.guess;
  const { before, after } = guess.synonym ? synonym : ask;
  return {
    before,
    text: guess.text,
    after,
    note: maybe.length > 0 ? noteMaybe : note,
    url: `/${lang}/stores?${new URLSearchParams({ q: guess.text })}`,
    maybe: storeCards(maybe, promotions, lang),
  };
}

// Reads the address, asks the services for data, passes plain texts of one language to the template.
export const showStores: RequestHandler = async (req, res) => {
  const lang = res.locals.lang as Lang;
  const t = res.locals.t as (typeof messages)["uz"];
  const { q, category, floor } = searchQuery.parse(req.query);
  const [found, promotions, categories, floors] = await Promise.all([
    findStores({ q, category, floor, lang }),
    findActivePromotions(),
    listCategories(),
    listFloors(),
  ]);

  const { stores } = found;
  const guess = guessView(found, promotions, lang);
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
    smart: smartSearchOn(),
    // A chosen category or floor may be the reason that nothing was found.
    narrowed: Boolean(category || floor !== undefined),
    // The empty places are filled in by search.js.
    guess: guess ?? { maybe: [] },
    nothing: stores.length === 0 && !guess,
    meaning: q && statsOn() && JSON.stringify(meaningOfFound(q, found)),
    // An empty card that search.js copies and fills in, so the card markup exists only once.
    blankCard: { url: "/", mapUrl: "/", imageUrl: "/", name: " ", category: " ", floor: " ", promotion: "", discount: "" },
  });
};

// The same search as the catalogue page, as JSON for public/js/search.js.
export const searchApi: RequestHandler = async (req, res) => {
  const { q, category, floor, lang } = searchQuery.parse(req.query);
  const [found, promotions] = await Promise.all([findStores({ q, category, floor, lang }), findActivePromotions()]);
  const { stores } = found;
  res.set("Cache-Control", "no-store").json({
    stores: storeCards(stores, promotions, lang),
    guess: guessView(found, promotions, lang),
    ...(q && statsOn() && { meaning: meaningOfFound(q, found) }),
  });
};

// The list under the search field of the home page: a few stores and the category where one can look further. Not a search for the statistics.
const MAX_SUGGESTIONS = 4;

export const suggestApi: RequestHandler = async (req, res) => {
  const { q, lang } = searchQuery.parse(req.query);
  const [found, promotions] = q ? await Promise.all([findStores({ q, lang }), findActivePromotions()]) : [{ stores: [], maybe: [] }, []];
  const further = (found.stores[0] ?? found.maybe[0])?.categoryId;
  res.set("Cache-Control", "no-store").json({
    stores: storeCards(found.stores.slice(0, MAX_SUGGESTIONS), promotions, lang),
    guess: guessView(found, promotions, lang),
    category: further?.isActive ? { name: further.name[lang], url: `/${lang}/stores?category=${further.slug}` } : undefined,
  });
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
