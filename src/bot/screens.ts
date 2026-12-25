import { InlineKeyboard } from "grammy";
import { phoneText, promotionDates, timeLeft } from "../controllers/present.js";
import { type Lang, messages } from "../i18n/index.js";
import type { findMall, listCategories, listFloors } from "../services/mallService.js";
import type { findActivePromotions } from "../services/promotionService.js";
import type { searchStores } from "../services/searchService.js";
import type { findActiveStore } from "../services/storeService.js";

// What the bot says: a text (Telegram HTML) and the buttons under it. Nothing here reads the database or calls Telegram.
export type Screen = { text: string; keyboard: InlineKeyboard; photo?: string };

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
    pairs(categories.map((category) => ({ text: category.name[lang], data: `category:${category.slug}` })));

  const storeButtons = (stores: Stores) =>
    pairs(stores.slice(0, MAX_STORES).map((store) => ({ text: store.name[lang], data: `store:${store.slug}` })));

  return {
    menu: (welcome = false): Screen => ({
      text: escapeHtml(welcome ? t.bot.welcome : t.bot.menuTitle),
      keyboard: new InlineKeyboard()
        .webApp(t.bot.openSite, page(""))
        .row()
        .text(t.bot.find, "find")
        .text(t.bot.promotions, "promotions")
        .row()
        .text(t.bot.map, "map")
        .text(t.bot.about, "about")
        .row()
        .text(t.bot.visit, "visit")
        .text(t.bot.contact, "contact")
        .row()
        .text(t.bot.language, "language")
        .text(t.bot.delete, "delete"),
    }),

    find: (categories: Awaited<ReturnType<typeof listCategories>>): Screen => ({
      text: escapeHtml(t.bot.findText),
      keyboard: withMenu(categoryButtons(categories)),
    }),

    // The answer to a text. The order is the one of the catalogue page.
    results: (q: string, stores: Stores, categories: Awaited<ReturnType<typeof listCategories>>): Screen => {
      if (stores.length === 0) return { text: escapeHtml(t.bot.notFound).replace("{q}", () => escapeHtml(q)), keyboard: withMenu(categoryButtons(categories)) };
      return {
        text: escapeHtml(t.bot.found.replace("{n}", String(stores.length))),
        keyboard: withMenu(storeButtons(stores).row().webApp(t.bot.more, page(`/stores?${new URLSearchParams({ q })}`))),
      };
    },

    category: (slug: string, name: string, stores: Stores): Screen => ({
      text: `${bold(name)}\n${escapeHtml(stores.length ? t.bot.found.replace("{n}", String(stores.length)) : t.bot.emptyCategory)}`,
      keyboard: withMenu(storeButtons(stores).row().webApp(t.bot.more, page(`/stores?${new URLSearchParams({ category: slug })}`)).row().text(`‹ ${t.home.categories}`, "find")),
    }),

    store: (store: FullStore, mall: Mall, promotions: Promotions): Screen => {
      const hours = (store.workingHours ?? mall?.workingHours)?.[lang];
      const facts = [
        `${escapeHtml(store.categoryId.name[lang])}, ${escapeHtml(store.floorId.name[lang])}`,
        hours && `${escapeHtml(t.store.hours)}: ${escapeHtml(hours)}`,
        store.phone && `${escapeHtml(t.store.phone)}: ${phoneLink(store.phone)}`,
        ...promotions.slice(0, 2).map((promotion) => `${escapeHtml(t.promotions.title)}: ${escapeHtml(cut(promotion.title[lang], 120))}`),
      ].filter(Boolean);
      const keyboard = new InlineKeyboard().webApp(t.actions.showOnMap, page(`/map?store=${store.slug}`)).row().webApp(t.bot.details, page(`/stores/${store.slug}`));
      if (store.telegramUrl) keyboard.url(t.actions.telegram, store.telegramUrl);
      const rest = `\n\n${facts.join("\n")}`;
      // The facts stay whole; only the description gives way. Counted with the marks, so the result is never too long.
      const room = MAX_CAPTION - rest.length - bold(store.name[lang]).length - 2;
      return {
        text: `${bold(store.name[lang])}\n\n${escapeHtml(cut(store.description[lang], Math.min(500, Math.max(1, room))))}${rest}`,
        keyboard: withMenu(keyboard),
        photo: store.imageUrl ? new URL(store.imageUrl, baseUrl).href : undefined,
      };
    },

    promotions: (promotions: Promotions, now: Date): Screen => {
      const keyboard = new InlineKeyboard();
      if (promotions.length === 0) return { text: escapeHtml(t.promotions.empty), keyboard: withMenu(keyboard) };
      const parts: string[] = [bold(t.promotions.title)];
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
      }
      return { text: parts.join("\n\n"), keyboard: withMenu(keyboard.webApp(t.home.allPromotions, page("/promotions"))) };
    },

    map: (floors: Awaited<ReturnType<typeof listFloors>>): Screen => {
      const keyboard = new InlineKeyboard();
      for (const floor of floors) keyboard.webApp(floor.name[lang], page(`/map?floor=${floor.number}`));
      return { text: escapeHtml(t.bot.mapText), keyboard: withMenu(keyboard) };
    },

    about: (mall: Mall): Screen => ({
      text: `${bold(t.site.name)}\n\n${escapeHtml(cut(mall?.about[lang] ?? t.about.empty, 3000))}`,
      keyboard: withMenu(new InlineKeyboard().webApp(t.bot.details, page("/about"))),
    }),

    visit: (mall: Mall): Screen => {
      const keyboard = new InlineKeyboard();
      if (mall?.mapUrl) keyboard.url(t.bot.city, mall.mapUrl);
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

    language: (): Screen => ({
      text: escapeHtml(t.bot.languageText),
      keyboard: withMenu(new InlineKeyboard().text("O'zbekcha", "language:uz").text("Русский", "language:ru")),
    }),

    help: (): Screen => ({
      text: escapeHtml(t.bot.helpText),
      keyboard: withMenu(new InlineKeyboard().webApp(t.bot.help, page("/help"))),
    }),

    // A short answer with the way back to the menu.
    note: (text: string): Screen => ({ text: escapeHtml(text), keyboard: withMenu() }),
  };
}

// Telegram itself turns a phone number into a link that calls. Ordinary spaces, or it would not recognise the number.
const phoneLink = (phone: string) => escapeHtml(phoneText(phone)!.replace(/\u00A0/g, " "));
