import { InlineKeyboard } from "grammy";
import { phoneText, promotionDates, shortDay, timeLeft } from "../controllers/present.js";
import { couponsMode } from "../config/env.js";
import { type Lang, messages } from "../i18n/index.js";
import { JOURNEY } from "../lib/features.js";
import { MAX_STOPS } from "../lib/journeyPlan.js";
import type { readCoupons } from "../services/couponService.js";
import type { findMall, listCategories, listFloors } from "../services/mallService.js";
import type { findActivePromotions } from "../services/promotionService.js";
import type { searchStores } from "../services/searchService.js";
import type { Found, Guess } from "../services/smartSearch.js";
import type { findActiveStore } from "../services/storeService.js";

// What the bot says: a text (Telegram HTML) and the buttons under it. Nothing here reads the database or calls Telegram.
// promotions: the ones the message really shows, for the statistics.
export type Screen = { text: string; keyboard: InlineKeyboard; photo?: string; promotions?: string[] };
// A question whose answer has to be a reply to it: Telegram opens the reply by itself.
export type Question = { text: string; placeholder: string };

type Mall = Awaited<ReturnType<typeof findMall>>;
type Stores = Awaited<ReturnType<typeof searchStores>>;
type FullStore = NonNullable<Awaited<ReturnType<typeof findActiveStore>>>;
type Promotions = Awaited<ReturnType<typeof findActivePromotions>>;

// More buttons than this cannot be looked through on a phone; the rest is one tap away in the catalogue.
const MAX_STORES = 20;
const MAX_PROMOTIONS = 8;
// Telegram refuses a longer text under a picture (1024) and a longer message (4096).
const MAX_CAPTION = 1024;
const MAX_MESSAGE = 4096;

// Texts from the database and from the visitor must not become markup.
export const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const bold = (text: string) => `<b>${escapeHtml(text)}</b>`;
// Telegram counts as JavaScript does: an emoji is two. Half of one becomes a replacement sign.
const cut = (text: string, max: number) => (text.length <= max ? text : `${text.slice(0, max - 1).toWellFormed()}…`);

// One small picture before the words, the same in both languages, so that a button is found at a glance.
// Pictures of our own would need Telegram Premium. Only the main step of a screen is green (style "success"); older apps show it plain.
// U+FE0F after 🛍️ and 🗺️ asks for the coloured picture.
const CATEGORY_EMOJI: Record<string, string> = { men: "👔", women: "👗", kids: "🧸", shoes: "👟", cosmetics: "💄", sweets: "☕" };
const categoryText = (category: { slug: string }, name: string) => `${CATEGORY_EMOJI[category.slug] ?? "🛍️"} ${name}`;

// The buttons and texts of one language. baseUrl is the public address: Telegram opens only whole https:// addresses.
export function screens(lang: Lang, baseUrl: string) {
  const t = messages[lang];
  const page = (path: string) => `${baseUrl}/${lang}${path}`;
  const withMenu = (keyboard = new InlineKeyboard()) => keyboard.row().text(`‹ ${t.bot.menu}`, "menu");

  // Two buttons in a row.
  const pairs = (buttons: { text: string; data: string }[]) => {
    const keyboard = new InlineKeyboard();
    buttons.forEach(({ text, data }, index) => {
      if (index > 0 && index % 2 === 0) keyboard.row();
      keyboard.text(text, data);
    });
    return keyboard;
  };

  const categoryButtons = (categories: Awaited<ReturnType<typeof listCategories>>) =>
    pairs(categories.map((category) => ({ text: categoryText(category, category.name[lang]), data: `category:${category.slug}` })));

  // Shopping Journey: the chosen stores travel in this link, in the text of each message of the journey. So the bot still keeps nothing
  // about the visitor (PRD: only the chat number, the language and the time), and every message knows its own list.
  const journeyTitle = (chosen: string[]) => `<a href="${escapeHtml(journeyPage(chosen))}">${bold(t.bot.journey.button)}</a>`;
  const journeyPage = (chosen: string[]) => page(`/journey${chosen.length ? `?stores=${chosen.join(",")}` : ""}`);
  const create = (keyboard: InlineKeyboard, chosen: string[]) => (chosen.length ? keyboard.row().webApp(`🗺️ ${t.journey.create}`, journeyPage(chosen)).success() : keyboard);
  // "✓ Gucci": a tap takes it away or adds it. "action" says which screen comes next.
  const tickButtons = (action: "here" | "list", stores: Stores, chosen: string[]) =>
    stores.slice(0, MAX_STORES).map(({ slug, name }) => ({ text: `${chosen.includes(slug) ? "✓ " : ""}${name[lang]}`, data: `trip-${action}:${slug}` }));
  const fill = (text: string, chosen: string[]) => escapeHtml(text.replace("{n}", String(chosen.length)).replace("{max}", String(MAX_STOPS)));

  const storeButtons = (stores: Stores, action: "store" | "hint" = "store") =>
    pairs(stores.slice(0, MAX_STORES).map((store) => ({ text: store.name[lang], data: `${action}:${store.slug}` })));

  // "Did you mean ...", in the words of the catalogue page.
  const guessLine = ({ text, synonym }: Guess) => {
    const { before, after } = synonym ? t.catalog.guess.synonym : t.catalog.guess.maybe;
    return `${escapeHtml(before)}${bold(text)}${escapeHtml(after)}`;
  };

  return {
    menu: (welcome = false): Screen => ({
      text: escapeHtml(welcome ? t.bot.welcome : t.bot.menuTitle),
      keyboard: new InlineKeyboard()
        .webApp(`🏬 ${t.bot.openSite}`, page(""))
        .success()
        .row()
        .add(...(JOURNEY ? [InlineKeyboard.text(`🛍️ ${t.bot.journey.button}`, "journey")] : []))
        .row()
        .text(`🔎 ${t.bot.find}`, "find")
        .text(`🎁 ${t.bot.promotions}`, "promotions")
        .row()
        .add(...(couponsMode() !== "off" ? [InlineKeyboard.text(`🎟️ ${t.bot.coupons.button}`, "coupons")] : []))
        .row()
        .text(`🗺️ ${t.bot.map}`, "map")
        .text(`💚 ${t.bot.about}`, "about")
        .row()
        .text(`📍 ${t.bot.visit}`, "visit")
        .text(`📞 ${t.bot.contact}`, "contact")
        .row()
        .text(`🌐 ${t.bot.language}`, "language")
        .text(t.bot.delete, "delete"),
    }),

    find: (categories: Awaited<ReturnType<typeof listCategories>>): Screen => ({
      text: escapeHtml(t.bot.findText),
      keyboard: withMenu(categoryButtons(categories)),
    }),

    // The answer to a text. The order is the one of the catalogue page.
    results: (q: string, { stores, guess, maybe }: Found, categories: Awaited<ReturnType<typeof listCategories>>): Screen => {
      if (guess && stores.length === 0) return { text: `${escapeHtml(t.catalog.guess.noteMaybe)} ${guessLine(guess)}`, keyboard: withMenu(storeButtons(maybe, "hint")) };
      if (stores.length === 0) return { text: escapeHtml(t.bot.notFound).replace("{q}", () => escapeHtml(q)), keyboard: withMenu(categoryButtons(categories)) };
      return {
        text: (guess ? `${guessLine(guess)}\n` : "") + escapeHtml(t.bot.found.replace("{n}", String(stores.length))),
        keyboard: withMenu(storeButtons(stores, guess ? "hint" : "store").row().webApp(t.bot.more, page(`/stores?${new URLSearchParams({ q: guess?.text ?? q })}`))),
      };
    },

    category: (slug: string, name: string, stores: Stores): Screen => ({
      text: `${bold(name)}\n${escapeHtml(stores.length ? t.bot.found.replace("{n}", String(stores.length)) : t.bot.emptyCategory)}`,
      keyboard: withMenu(storeButtons(stores).row().webApp(t.bot.more, page(`/stores?${new URLSearchParams({ category: slug })}`)).row().text(`‹ ${t.home.categories}`, "find")),
    }),

    store: (store: FullStore, mall: Mall, promotions: Promotions): Screen => {
      const shown = promotions.slice(0, 2);
      const hours = (store.workingHours ?? mall?.workingHours)?.[lang];
      const facts = [
        `${escapeHtml(store.categoryId.name[lang])}, ${escapeHtml(store.floorId.name[lang])}`,
        hours && `${escapeHtml(t.store.hours)}: ${escapeHtml(hours)}`,
        store.phone && `${escapeHtml(t.store.phone)}: ${phoneLink(store.phone)}`,
        ...shown.map((promotion) => `${escapeHtml(t.promotions.title)}: ${escapeHtml(cut(promotion.title[lang], 120))}`),
      ].filter(Boolean);
      const keyboard = new InlineKeyboard().webApp(`📍 ${t.actions.showOnMap}`, page(`/map?store=${store.slug}`)).success().row().webApp(t.bot.details, page(`/stores/${store.slug}`));
      if (store.telegramUrl) keyboard.url(t.actions.telegram, store.telegramUrl);
      const rest = `\n\n${facts.join("\n")}`;
      // The facts stay whole; only the description gives way. Counted with the marks, so the result is never too long.
      const room = MAX_CAPTION - rest.length - bold(store.name[lang]).length - 2;
      return {
        text: `${bold(store.name[lang])}\n\n${escapeHtml(cut(store.description[lang], Math.min(500, Math.max(1, room))))}${rest}`,
        keyboard: withMenu(keyboard),
        photo: store.imageUrl ? new URL(store.imageUrl, baseUrl).href : undefined,
        promotions: shown.map(({ _id }) => String(_id)),
      };
    },

    promotions: (promotions: Promotions, now: Date, coupons = new Set<string>()): Screen => {
      const keyboard = new InlineKeyboard();
      if (promotions.length === 0) return { text: escapeHtml(t.promotions.empty), keyboard: withMenu(keyboard) };
      const parts: string[] = [bold(t.promotions.title)];
      const seen: string[] = [];
      let length = parts[0]!.length;
      for (const promotion of promotions.slice(0, MAX_PROMOTIONS)) {
        const store = promotion.storeId;
        const part = [
          bold(promotion.title[lang]) + (promotion.discountPercent ? ` (−${promotion.discountPercent}%)` : ""),
          store && escapeHtml(store.name[lang]),
          `${promotionDates(promotion.startsAt, promotion.endsAt, lang)}. ${timeLeft(now, promotion.endsAt, lang)}`,
        ].filter(Boolean).join("\n");
        if (length + part.length + 2 > MAX_MESSAGE) break;
        length += part.length + 2;
        parts.push(part);
        seen.push(String(promotion._id));
        if (coupons.has(String(promotion._id))) {
          const name = [promotion.discountPercent && `−${promotion.discountPercent}%`, store ? store.name[lang] : t.site.name].filter(Boolean).join(" ");
          keyboard.text(`🎟️ ${t.bot.coupons.get.replace("{name}", () => cut(name, 40))}`, `coupon:${promotion._id}`).row();
        }
      }
      return { text: parts.join("\n\n"), keyboard: withMenu(keyboard.webApp(`🎁 ${t.home.allPromotions}`, page("/promotions")).success()), promotions: seen };
    },

    coupon: (coupon: Awaited<ReturnType<typeof readCoupons>>[number], isNew: boolean): Screen => {
      const { campaign, state, expiresAt } = coupon;
      const lastDay = t.coupons.until.replace("{date}", shortDay(new Date(expiresAt.getTime() - 1), lang));
      const facts = [
        `${campaign.discountPercent ? `${bold(`−${campaign.discountPercent}%`)}, ` : ""}${escapeHtml(campaign.title[lang])}`,
        campaign.storeName && escapeHtml(campaign.storeName[lang]),
        escapeHtml(state === "active" ? lastDay : t.coupons.states[state]),
      ].filter(Boolean).join("\n");
      const heading = bold(isNew ? t.bot.coupons.ready : t.bot.coupons.have);
      const keyboard = new InlineKeyboard();
      // The QR changes every 30 seconds, so it is not a picture in the chat but a page.
      if (state === "active") keyboard.webApp(`🎟️ ${t.bot.coupons.open}`, page(`/coupons?coupon=${coupon._id}`)).success().row();
      return {
        text: `${heading}\n\n${facts}${state === "active" ? `\n\n${escapeHtml(t.bot.coupons.show)}` : ""}`,
        keyboard: keyboard.text(t.bot.coupons.button, "coupons").text(`‹ ${t.bot.menu}`, "menu"),
      };
    },

    coupons: (active: number): Screen => ({
      text: escapeHtml(active ? t.bot.coupons.list.replace("{n}", String(active)) : t.bot.coupons.empty),
      keyboard: withMenu(new InlineKeyboard().webApp(`🎟️ ${t.bot.coupons.openAll}`, page("/coupons")).success().row().text(`🎁 ${t.bot.promotions}`, "promotions")),
    }),

    deleteQuestion: (active: number): Screen => ({
      text: escapeHtml(t.bot.coupons.deleteAsk.replace("{n}", String(active))),
      keyboard: withMenu(new InlineKeyboard().text(t.bot.coupons.deleteYes, "delete:yes")),
    }),

    map: (floors: Awaited<ReturnType<typeof listFloors>>): Screen => {
      const keyboard = new InlineKeyboard();
      for (const floor of floors) keyboard.webApp(`🗺️ ${floor.name[lang]}`, page(`/map?floor=${floor.number}`));
      return { text: escapeHtml(t.bot.mapText), keyboard: withMenu(keyboard) };
    },

    about: (mall: Mall): Screen => ({
      text: `${bold(t.site.name)}\n\n${escapeHtml(cut(mall?.about[lang] ?? t.about.empty, 3000))}`,
      keyboard: withMenu(new InlineKeyboard().webApp(t.bot.details, page("/about"))),
    }),

    visit: (mall: Mall): Screen => {
      const keyboard = new InlineKeyboard();
      if (mall?.mapUrl) keyboard.url(`📍 ${t.bot.city}`, mall.mapUrl);
      const text = mall
        ? `${bold(t.about.address)}\n${escapeHtml(mall.address[lang])}\n\n${bold(t.about.hours)}\n${escapeHtml(mall.workingHours[lang])}`
        : escapeHtml(t.about.empty);
      return { text, keyboard: withMenu(keyboard) };
    },

    // ownUrl: the mall's Telegram address is often this bot, and a button to the same chat would do nothing.
    contact: (mall: Mall, ownUrl: string): Screen => {
      const keyboard = new InlineKeyboard();
      const telegram = mall?.telegramUrl && mall.telegramUrl.toLowerCase() !== ownUrl.toLowerCase() ? mall.telegramUrl : undefined;
      if (telegram) keyboard.url(t.actions.telegram, telegram);
      const text = mall?.phone ? `${bold(t.about.phone)}\n${phoneLink(mall.phone)}` : telegram ? bold(t.bot.contact) : escapeHtml(t.about.empty);
      return { text, keyboard: withMenu(keyboard) };
    },

    // The chosen stores (a tap removes one), and the two ways to add more.
    journey: (stores: Stores, categories: Awaited<ReturnType<typeof listCategories>>, full = false): Screen => {
      const chosen = stores.map(({ slug }) => slug);
      const { empty, chosen: heading, removeHint, full: tooMany, find } = t.bot.journey;
      const text = chosen.length
        ? `${fill(heading, chosen)}\n${stores.map(({ name, floorId }) => `• ${escapeHtml(name[lang])}, ${escapeHtml(floorId.name[lang])}`).join("\n")}\n\n${fill(full ? tooMany : removeHint, chosen)}`
        : escapeHtml(empty);
      const keyboard = create(pairs(tickButtons("list", stores, chosen)), chosen).row();
      categories.forEach((category, index) => {
        if (index > 0 && index % 2 === 0) keyboard.row();
        keyboard.text(categoryText(category, category.name[lang]), `trip-category:${category.slug}`);
      });
      return { text: `${journeyTitle(chosen)}\n\n${text}`, keyboard: withMenu(keyboard.row().text(`🔎 ${find}`, "trip-find")) };
    },

    journeyCategory: (name: string, stores: Stores, chosen: string[], full = false): Screen => ({
      text: `${journeyTitle(chosen)}\n${bold(name)}\n\n${stores.length ? fill(full ? t.bot.journey.full : t.bot.journey.pick, chosen) : escapeHtml(t.bot.emptyCategory)}`,
      keyboard: create(pairs(tickButtons("here", stores, chosen)), chosen).row().text(`‹ ${t.bot.journey.list} (${chosen.length})`, "trip"),
    }),

    journeyQuestion: (chosen: string[]): Question => ({
      text: `${journeyTitle(chosen)}\n\n${escapeHtml(t.bot.journey.ask)}`,
      placeholder: t.bot.journey.placeholder,
    }),

    journeyResults: (q: string, { stores, guess, maybe }: Found, chosen: string[]): Screen => ({
      text: `${journeyTitle(chosen)}\n\n${guess ? `${guessLine(guess)}\n` : ""}${escapeHtml(stores.length || guess ? t.bot.journey.found : t.bot.journey.notFound).replace("{q}", () => escapeHtml(guess?.text ?? q))}`,
      keyboard: pairs(tickButtons("list", stores.length ? stores : maybe, chosen)).row().text(`🔎 ${t.bot.journey.find}`, "trip-find").text(`‹ ${t.bot.journey.list} (${chosen.length})`, "trip"),
    }),

    language: (): Screen => ({
      text: escapeHtml(t.bot.languageText),
      keyboard: withMenu(new InlineKeyboard().text("🇺🇿 O'zbekcha", "language:uz").text("🇷🇺 Русский", "language:ru")),
    }),

    // counted: whether the answers to this chat are counted; undefined while the statistics are off.
    help: (counted?: boolean): Screen => {
      const keyboard = new InlineKeyboard().webApp(`📖 ${t.bot.help}`, page("/help"));
      const text = couponsMode() === "off" ? t.bot.helpText : `${t.bot.helpText}\n\n${t.bot.coupons.help}`;
      if (counted === undefined) return { text: escapeHtml(text), keyboard: withMenu(keyboard) };
      keyboard.row().text(counted ? t.bot.stats.refuse : t.bot.stats.join, counted ? "stats:off" : "stats:on");
      return { text: escapeHtml(`${text}\n\n${counted ? t.bot.stats.on : t.bot.stats.off}`), keyboard: withMenu(keyboard) };
    },

    // A short answer with the way back to the menu.
    note: (text: string): Screen => ({ text: escapeHtml(text), keyboard: withMenu() }),
  };
}

// Telegram itself turns a phone number into a link that calls. Ordinary spaces, or it would not recognise the number.
const phoneLink = (phone: string) => escapeHtml(phoneText(phone)!.replace(/\u00A0/g, " "));
