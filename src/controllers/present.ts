import { type Lang, messages } from "../i18n/index.js";
import { daysBetween } from "../lib/tashkentTime.js";
import type { findMall } from "../services/mallService.js";
import type { findActivePromotions } from "../services/promotionService.js";
import type { searchStores } from "../services/searchService.js";
import { fresh } from "../lib/version.js";

// Turn database records into plain texts of one language for the templates.
type StoreRecord = Awaited<ReturnType<typeof searchStores>>[number];
type PromotionRecord = Awaited<ReturnType<typeof findActivePromotions>>[number];
type MallRecord = NonNullable<Awaited<ReturnType<typeof findMall>>>;

// Categories that have their own icon in public/img/icons.svg; a category added later gets the general one.
const CATEGORY_ICONS = ["men", "women", "kids", "shoes", "cosmetics", "sweets"];
export const categoryIcon = (slug: string) => (CATEGORY_ICONS.includes(slug) ? slug : "stores");

// Every field is a plain text ("" = nothing to show): public/js/search.js copies them into the same markup.
export function storeCard(store: StoreRecord, lang: Lang, promotion?: PromotionRecord) {
  return {
    url: `/${lang}/stores/${store.slug}`,
    mapUrl: `/${lang}/map?store=${store.slug}`,
    name: store.name[lang],
    category: store.categoryId.name[lang],
    floor: store.floorId.name[lang],
    imageUrl: store.imageUrl && fresh(store.imageUrl),
    promotion: promotion?.title[lang] ?? "",
    discount: discount(promotion),
  };
}

// Cards with the promotion each store has now. The promotions arrive sorted, so the one that ends first is shown; one with a coupon
// goes before it, so that the mark "coupon" always belongs to the promotion beside it.
export function storeCards(stores: StoreRecord[], promotions: PromotionRecord[], lang: Lang, coupons = new Set<string>()) {
  const byStore = new Map<string, PromotionRecord>();
  const has = (promotion: PromotionRecord | undefined) => Boolean(promotion && coupons.has(String(promotion._id)));
  for (const promotion of promotions.toSorted((a, b) => Number(has(b)) - Number(has(a)))) {
    const id = promotion.storeId?._id.toString();
    if (id && !byStore.has(id)) byStore.set(id, promotion);
  }
  return stores.map((store) => {
    const promotion = byStore.get(store._id.toString());
    return { ...storeCard(store, lang, promotion), ...(has(promotion) && { coupon: messages[lang].coupons.mark }) };
  });
}

// endsAt is the first moment after the promotion, so the last day shown is one millisecond earlier.
export function promotionDates(startsAt: Date, endsAt: Date, lang: Lang): string {
  const range = new Intl.DateTimeFormat(lang, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Tashkent",
  }).formatRange(startsAt, new Date(endsAt.getTime() - 1));
  // Unbreakable hyphens and spaces: on a narrow screen the line may break only after the dash.
  return range.replace(/-/g, "\u2011").replace(/(?<![\s–])\s(?![\s–])/g, "\u00A0");
}

// "26-yanvar", "26 января"
export const shortDay = (moment: Date, lang: Lang) =>
  new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", timeZone: "Asia/Tashkent" }).format(moment).replace(/-/g, "\u2011").replace(/\s/g, "\u00A0");

// "Bugun oxirgi kun" on the last day, "3 kun qoldi" three days before it. Russian needs three plural forms.
export function timeLeft(now: Date, endsAt: Date, lang: Lang): string {
  const days = daysBetween(now, new Date(endsAt.getTime() - 1));
  const { lastDay, daysLeft } = messages[lang].promotions;
  if (days < 1) return lastDay;
  const form = new Intl.PluralRules(lang).select(days);
  return (form === "one" || form === "few" ? daysLeft[form] : daysLeft.many).replace("{n}", String(days));
}

// The badge text: "−20%", or empty when the promotion has no percentage.
function discount(promotion: PromotionRecord | undefined): string {
  return promotion?.discountPercent ? `−${promotion.discountPercent}%` : "";
}

const OWN_PHOTO = /^\/img\/photos\/promo-[a-z]+\.webp$/;

export function promotionCard(promotion: PromotionRecord, lang: Lang, coupons = new Set<string>(), now = new Date()) {
  const store = promotion.storeId;
  return {
    // A coupon can still be had.
    coupon: coupons.has(promotion._id.toString()),
    id: promotion._id.toString(),
    title: promotion.title[lang],
    terms: promotion.terms[lang],
    imageUrl: promotion.imageUrl && fresh(promotion.imageUrl),
    // Our own promotion photos also have a file of double size for large screens.
    largeImageUrl: OWN_PHOTO.test(promotion.imageUrl ?? "") ? fresh(promotion.imageUrl!.replace(".webp", "-large.webp")) : "",
    discount: discount(promotion),
    timeLeft: timeLeft(now, promotion.endsAt, lang),
    dates: promotionDates(promotion.startsAt, promotion.endsAt, lang),
    store: store && { name: store.name[lang], url: `/${lang}/stores/${store.slug}` },
  };
}

// "+998901234567" is easier to read as "+998 90 123 45 67".
export const phoneText = (phone: string | null | undefined) =>
  phone?.replace(/^(\+998)(\d{2})(\d{3})(\d{2})(\d{2})$/, "$1\u00A0$2\u00A0$3\u00A0$4\u00A0$5");

export function mallView(mall: MallRecord, lang: Lang) {
  return {
    about: mall.about[lang],
    address: mall.address[lang],
    workingHours: mall.workingHours[lang],
    phone: mall.phone,
    phoneText: phoneText(mall.phone),
    telegramUrl: mall.telegramUrl,
    telegramName: mall.telegramUrl?.replace("https://t.me/", "@"),
    mapUrl: mall.mapUrl,
  };
}
