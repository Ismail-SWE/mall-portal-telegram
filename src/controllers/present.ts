import { type Lang, messages } from "../i18n/index.js";
import { daysBetween } from "../lib/tashkentTime.js";
import type { findMall } from "../services/mallService.js";
import type { findActivePromotions } from "../services/promotionService.js";
import type { searchStores } from "../services/searchService.js";

// Turn database records into plain texts of one language for the templates.
type StoreRecord = Awaited<ReturnType<typeof searchStores>>[number];
type PromotionRecord = Awaited<ReturnType<typeof findActivePromotions>>[number];
type MallRecord = NonNullable<Awaited<ReturnType<typeof findMall>>>;

export function storeCard(store: StoreRecord, lang: Lang) {
  return {
    url: `/${lang}/stores/${store.slug}`,
    name: store.name[lang],
    category: store.categoryId.name[lang],
    floor: store.floorId.name[lang],
    imageUrl: store.imageUrl,
  };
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

export function promotionCard(promotion: PromotionRecord, lang: Lang, now = new Date()) {
  const store = promotion.storeId;
  return {
    title: promotion.title[lang],
    terms: promotion.terms[lang],
    imageUrl: promotion.imageUrl,
    discount: discount(promotion),
    timeLeft: timeLeft(now, promotion.endsAt, lang),
    dates: promotionDates(promotion.startsAt, promotion.endsAt, lang),
    store: store && { name: store.name[lang], url: `/${lang}/stores/${store.slug}` },
  };
}

export function mallView(mall: MallRecord, lang: Lang) {
  return {
    about: mall.about[lang],
    address: mall.address[lang],
    workingHours: mall.workingHours[lang],
    phone: mall.phone,
    telegramUrl: mall.telegramUrl,
    mapUrl: mall.mapUrl,
  };
}
