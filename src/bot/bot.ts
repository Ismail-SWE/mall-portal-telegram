import { Bot, type BotConfig, type Context, GrammyError, HttpError as NoAnswer } from "grammy";
import type { MessageEntity } from "grammy/types";
import { RateLimiterMemory, type RateLimiterRes } from "rate-limiter-flexible";
import { couponsMode, hasCouponSecret, statsOn } from "../config/env.js";
import { isDbOutage } from "../db.js";
import { type Lang, messages } from "../i18n/index.js";
import { inBackground } from "../lib/background.js";
import { JOURNEY } from "../lib/features.js";
import { HttpError } from "../lib/httpError.js";
import { MAX_STOPS } from "../lib/journeyPlan.js";
import { type BotAction, type BotEvent } from "../lib/statTally.js";
import { fresh } from "../lib/version.js";
import { findChat, forgetChat, saveChatLanguage, saveChatStats } from "../services/botChatService.js";
import { claimCoupon, countActiveCoupons, forgetPerson, readCoupons, withCoupons } from "../services/couponService.js";
import { findMall, listCategories, listFloors } from "../services/mallService.js";
import { findActivePromotions } from "../services/promotionService.js";
import { searchStores } from "../services/searchService.js";
import { findStores, meaningOfFound } from "../services/smartSearch.js";
import { countEvents } from "../services/statsService.js";
import { findActiveStore } from "../services/storeService.js";
import { journeyQuery, MAX_QUERY } from "../validators/searchQuery.js";
import { type Screen, screens } from "./screens.js";

// lang: chosen in this chat, or guessed from the visitor's Telegram until then.
// noStats: this chat is not to be counted.
// did: what this message or tap was, for the statistics. Never the text of a message.
export type BotContext = Context & { lang: Lang; did?: Omit<BotEvent, "type">; noStats?: boolean };

// Everything the bot must be sent by Telegram (scripts/set-webhook.ts).
export const UPDATES = ["message", "callback_query", "my_chat_member"] as const;

const guess = (ctx: Context): Lang => (ctx.from?.language_code?.startsWith("ru") ? "ru" : "uz");
const typeOf = (error: unknown) => (error instanceof Error ? error.name : "unknown error");
// The database does not answer (src/db.ts).
const isUnavailable = (error: unknown) => isDbOutage(error) || (error instanceof HttpError && error.status === 503);

// Fails before grammY's 10 second webhook limit. Later than that Telegram has already heard "received", and an error
// thrown then has nobody to catch it: Node would print it with the bot's token inside, and stop the server.
function inTime<T>(work: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(reject, 8000, new HttpError(503, "The database is too slow"));
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

// What the bot does. The same bot is used by the webhook (live) and by long polling (local).
// It reads the same services as the site, so both always show the same data (PRD F12).
export function createBot(token: string, baseUrl: string, config?: BotConfig<BotContext>) {
  const bot = new Bot<BotContext>(token, config);
  // One chat may not keep the database busy. In memory: the chat numbers are written nowhere.
  const limit = new RateLimiterMemory({ points: 40, duration: 60 });

  // A failed reply (for example, the user blocked the bot) must not make Telegram resend forever.
  const safe = bot.errorBoundary(async (failure) => {
    const { error, ctx } = failure;
    // Only the error type: a network error message can contain the request address with the token.
    console.error("Bot handler failed:", typeOf(error));
    // A block that could not be noted: the route then answers 503, and Telegram tells us again when the database is back.
    if (ctx.myChatMember) throw error;
    // Telegram refused or did not answer; one more message would have the same end and take time.
    if (error instanceof GrammyError || error instanceof NoAnswer || !ctx.chat) return;
    const { unavailable, server } = messages[ctx.lang ?? guess(ctx)].errors;
    const { title, text } = isUnavailable(error) ? unavailable : server;
    await ctx.reply(`${title}. ${text}`).catch(() => {});
  });

  // web_app buttons work only in private chats, and nobody asked for answers in groups.
  const chat = safe.chatType("private");

  // The visitor blocked the bot: nothing about the chat is kept.
  chat.on("my_chat_member", async (ctx) => {
    if (ctx.myChatMember.new_chat_member.status === "kicked") await inTime(forgetChat(ctx.chat.id));
  });

  chat.use(async (ctx, next) => {
    ctx.lang = guess(ctx);
    // The clock on the tapped button stops. An old button cannot be answered any more; that is not a fault.
    const answered = ctx.callbackQuery ? ctx.answerCallbackQuery().catch(() => {}) : undefined;
    try {
      await limit.consume(ctx.chat.id);
    } catch (refusal) {
      // Said once a minute, then silence: answering each message would help to keep us busy.
      if ((refusal as RateLimiterRes).consumedPoints === limit.points + 1) await ctx.reply(messages[ctx.lang].bot.tooMany);
      return void (await answered);
    }
    const known = await findChat(ctx.chat.id);
    ctx.lang = known?.lang ?? ctx.lang;
    ctx.noStats = known?.noStats ?? false;
    // The answer may change the language; the visitor asked in this one.
    const { lang } = ctx;
    await Promise.all([next(), answered]);
    // After the answer, and nobody waits for it. Telegram gives each update its own number, so one sent twice is counted once.
    if (ctx.did && !ctx.noStats && statsOn()) {
      inBackground("Counting a bot answer", countEvents(`bot:${ctx.update.update_id}`, { channel: "bot", lang, device: "none" }, [{ type: "bot", ...ctx.did }]));
    }
  });

  const say = (ctx: BotContext) => screens(ctx.lang, baseUrl);

  // Notes what the visitor asked for. "delete" is not among them: who wants to be forgotten is not counted at that moment.
  const did = (action: BotAction) => (ctx: BotContext, next: () => Promise<void>) => {
    ctx.did = { action };
    return next();
  };

  const counted = (ctx: BotContext) => (statsOn() ? !ctx.noStats : undefined);

  // Each screen can be opened with a command and with a button.
  const open = {
    menu: async (ctx: BotContext) => show(ctx, say(ctx).menu()),
    find: async (ctx: BotContext) => show(ctx, say(ctx).find(await listCategories())),
    promotions: async (ctx: BotContext) => {
      const promotions = await findActivePromotions();
      const screen = say(ctx).promotions(promotions, new Date(), await withCoupons(promotions));
      if (ctx.did) ctx.did.seen = screen.promotions;
      await show(ctx, screen);
    },
    map: async (ctx: BotContext) => show(ctx, say(ctx).map(await listFloors())),
    about: async (ctx: BotContext) => show(ctx, say(ctx).about(await findMall())),
    visit: async (ctx: BotContext) => show(ctx, say(ctx).visit(await findMall())),
    contact: async (ctx: BotContext) => show(ctx, say(ctx).contact(await findMall(), `https://t.me/${ctx.me.username}`)),
    language: async (ctx: BotContext) => show(ctx, say(ctx).language()),
    // Active coupons would be lost with the rest, so that is said first.
    delete: async (ctx: BotContext) => {
      const active = hasCouponSecret() ? await countActiveCoupons(ctx.chat!.id) : 0;
      if (active > 0) await show(ctx, say(ctx).deleteQuestion(active));
      else await forget(ctx);
    },
  };

  // The number of a private chat is the number of the person: the coupons of the Mini App and of the bot are the same ones.
  const forget = async (ctx: BotContext) => {
    // The coupons first: when that fails, nothing is said to be deleted, and the visitor can try again.
    const had = hasCouponSecret() && (await readCoupons(ctx.chat!.id)).length > 0;
    if (had) await forgetPerson(ctx.chat!.id);
    await forgetChat(ctx.chat!.id);
    ctx.lang = guess(ctx);
    const { deleted, stats, coupons } = messages[ctx.lang].bot;
    await show(ctx, say(ctx).note([deleted, had && coupons.deleted, statsOn() && stats.deleted].filter(Boolean).join("\n\n")));
  };

  const showCoupons = async (ctx: BotContext) => show(ctx, say(ctx).coupons(await countActiveCoupons(ctx.chat!.id)));
  const giveCoupon = async (ctx: BotContext, promotionId: string) => {
    const claim = await inTime(claimCoupon(promotionId, { telegramId: ctx.chat!.id, channel: "bot", lang: ctx.lang, counted: !ctx.noStats }));
    if (!("couponId" in claim)) return show(ctx, say(ctx).note(messages[ctx.lang].coupons[claim.result as "none"]));
    const coupon = (await readCoupons(ctx.chat!.id)).find(({ _id }) => _id.equals(claim.couponId));
    if (coupon) await show(ctx, say(ctx).coupon(coupon, claim.result === "new"));
  };

  // The links of the site: t.me/<bot>?start=c_<promotion> and ?start=coupons.
  chat.command("start", did("start"), async (ctx) => {
    const promotionId = /^c_([0-9a-f]{24})$/.exec(ctx.match)?.[1];
    if (couponsMode() !== "off" && promotionId) return giveCoupon(ctx, promotionId);
    if (couponsMode() !== "off" && ctx.match === "coupons") return showCoupons(ctx);
    await show(ctx, say(ctx).menu(true));
  });
  // Switched off: these fall through, and the visitor gets the menu, as for any unknown command or old button.
  const withCouponsOn = chat.filter(() => couponsMode() !== "off");
  withCouponsOn.command("coupons", did("coupons"), showCoupons);
  withCouponsOn.callbackQuery("coupons", did("coupons"), showCoupons);
  withCouponsOn.callbackQuery(/^coupon:([0-9a-f]{24})$/, (ctx) => {
    // Only here: who comes from the site by a link was counted there when the button was pressed.
    ctx.did = { action: "coupons", opened: ctx.match[1]! };
    return giveCoupon(ctx, ctx.match[1]!);
  });
  chat.callbackQuery(["coupons", /^coupon:/], open.menu);
  chat.callbackQuery("delete:yes", forget);
  chat.command("menu", did("menu"), open.menu);
  chat.command("stores", did("find"), open.find);
  chat.command("promotions", did("promotions"), open.promotions);
  chat.command("map", did("map"), open.map);
  chat.command("visit", did("visit"), open.visit);
  chat.command("language", did("language"), open.language);
  chat.command("delete", open.delete);
  chat.command("help", did("help"), (ctx) => show(ctx, say(ctx).help(counted(ctx))));

  for (const [name, handler] of Object.entries(open)) {
    if (name === "delete") chat.callbackQuery(name, handler);
    else chat.callbackQuery(name, did(name as BotAction), handler);
  }

  // The tap itself is not counted. The screen that comes back shows the new choice.
  chat.callbackQuery(/^stats:(on|off)$/, async (ctx) => {
    ctx.noStats = ctx.match[1] === "off";
    await saveChatStats(ctx.chat.id, !ctx.noStats, ctx.lang);
    await show(ctx, say(ctx).help(counted(ctx)));
  });

  chat.callbackQuery(/^language:(uz|ru)$/, async (ctx) => {
    ctx.lang = ctx.match[1] as Lang;
    ctx.did = { action: "language" };
    await saveChatLanguage(ctx.chat.id, ctx.lang);
    await show(ctx, { ...say(ctx).menu(), text: messages[ctx.lang].bot.languageSaved });
  });

  chat.callbackQuery(/^category:([a-z0-9-]{1,50})$/, async (ctx) => {
    const slug = ctx.match[1]!;
    const category = (await listCategories()).find((item) => item.slug === slug);
    // Hidden by the admin after the button was sent.
    if (!category) return open.find(ctx);
    ctx.did = { action: "category", category: slug };
    await show(ctx, say(ctx).category(slug, category.name[ctx.lang], await searchStores({ q: "", category: slug, lang: ctx.lang })));
  });

  // hint: the same store, offered by Smart Search.
  chat.callbackQuery(/^(store|hint):([a-z0-9-]{1,50})$/, async (ctx) => {
    const store = await findActiveStore(ctx.match[2]!);
    if (!store) return show(ctx, say(ctx).note(messages[ctx.lang].bot.gone));
    const [mall, promotions] = await Promise.all([store.workingHours ? null : findMall(), findActivePromotions({ storeId: store._id })]);
    const screen = say(ctx).store({ ...store, imageUrl: store.imageUrl && fresh(store.imageUrl) }, mall, promotions);
    ctx.did = { action: "store", store: store.slug, hint: ctx.match[1] === "hint", seen: screen.promotions };
    await show(ctx, screen);
  });

  if (JOURNEY) {
    // The stores of the journey that this message belongs to, only those that are still open, in the order of choosing.
    const readChosen = async (ctx: BotContext, message: unknown) => {
      const open = await searchStores({ q: "", lang: ctx.lang });
      const chosen = (chosenIn(message, baseUrl) ?? []).flatMap((slug) => open.find((store) => store.slug === slug) ?? []);
      return { open, chosen: chosen.slice(0, MAX_STOPS) };
    };
    const tapped = (ctx: BotContext) => readChosen(ctx, ctx.callbackQuery?.message);

    chat.callbackQuery(["journey", "trip"], did("journey"), async (ctx) => {
      const [{ chosen }, categories] = await Promise.all([tapped(ctx), listCategories()]);
      await show(ctx, say(ctx).journey(chosen, categories));
    });

    type Stores = Awaited<ReturnType<typeof searchStores>>;
    const slugs = (stores: Stores) => stores.map(({ slug }) => slug);
    const showCategory = async (ctx: BotContext, slug: string, open: Stores, chosen: Stores, full = false) => {
      const categories = await listCategories();
      const category = categories.find((item) => item.slug === slug);
      // Hidden by the admin after the button was sent.
      if (!category) return show(ctx, say(ctx).journey(chosen, categories, full));
      const inside = open.filter((store) => store.categoryId.slug === slug);
      await show(ctx, say(ctx).journeyCategory(category.name[ctx.lang], inside, slugs(chosen), full));
    };
    chat.callbackQuery(/^trip-category:([a-z0-9-]{1,50})$/, did("journey"), async (ctx) => {
      const { open, chosen } = await tapped(ctx);
      await showCategory(ctx, ctx.match[1]!, open, chosen);
    });

    // Adds the store or takes it away. "here" stays in its category, "list" goes to the chosen stores.
    chat.callbackQuery(/^trip-(here|list):([a-z0-9-]{1,50})$/, did("journey"), async (ctx) => {
      const [, screen, slug] = ctx.match;
      const { open, chosen } = await tapped(ctx);
      const store = open.find((item) => item.slug === slug);
      const has = store && chosen.includes(store);
      const full = !has && chosen.length >= MAX_STOPS;
      const after = has ? chosen.filter((item) => item !== store) : full || !store ? chosen : [...chosen, store];
      if (screen === "here" && store) return showCategory(ctx, store.categoryId.slug, open, after, full);
      await show(ctx, say(ctx).journey(after, await listCategories(), full));
    });

    chat.callbackQuery("trip-find", did("journey"), async (ctx) => {
      const { text, placeholder } = say(ctx).journeyQuestion(slugs((await tapped(ctx)).chosen));
      await ctx.reply(text, { parse_mode: "HTML", link_preview_options: { is_disabled: true }, reply_markup: { force_reply: true, input_field_placeholder: placeholder } });
    });

    // The answer to that question. Any other text goes on to the ordinary search below.
    chat.on("message:text", async (ctx, next) => {
      const question = ctx.message.reply_to_message;
      const q = ctx.message.text.trim().slice(0, MAX_QUERY).toWellFormed();
      if (!q || q.startsWith("/") || question?.from?.id !== ctx.me.id || !chosenIn(question, baseUrl)) return next();
      const [{ chosen }, found] = await Promise.all([readChosen(ctx, question), findStores({ q, lang: ctx.lang })]);
      ctx.did = { action: "search", ...meaningOfFound(q, found) };
      await show(ctx, say(ctx).journeyResults(q, found, slugs(chosen)));
    });
  }

  // Any other text is a search, with the same service as the catalogue page. A wrong command is not.
  // toWellFormed: Telegram refuses an emoji that was cut in the middle.
  chat.on("message:text", async (ctx) => {
    const q = ctx.message.text.trim().slice(0, MAX_QUERY).toWellFormed();
    if (!q || q.startsWith("/")) return open.menu(ctx);
    const found = await findStores({ q, lang: ctx.lang });
    ctx.did = { action: "search", ...meaningOfFound(q, found) };
    await show(ctx, say(ctx).results(q, found, found.stores.length || found.guess ? [] : await listCategories()));
  });

  // A picture, a voice message, a sticker.
  chat.on("message", (ctx) => show(ctx, say(ctx).note(messages[ctx.lang].bot.onlyText)));

  return bot;
}

// The stores in the journey link of a message (screens.ts); null when there is no such link. It came back from outside, so it is
// read as carefully as an address of the site.
function chosenIn(message: unknown, baseUrl: string): string[] | null {
  const { entities } = (message ?? {}) as { entities?: MessageEntity[] };
  for (const entity of entities ?? []) {
    if (entity.type !== "text_link" || !URL.canParse(entity.url)) continue;
    const { origin, pathname, searchParams } = new URL(entity.url);
    if (origin === new URL(baseUrl).origin && /\/(uz|ru)\/journey$/.test(pathname)) return journeyQuery.parse({ stores: searchParams.get("stores") ?? "" }).stores;
  }
  return null;
}

// A tapped button changes its own message, so the chat does not fill up. A store has a picture and is always a new message:
// the list above it stays for the next choice.
async function show(ctx: BotContext, { text, keyboard, photo }: Screen): Promise<void> {
  const extra = { parse_mode: "HTML", reply_markup: keyboard } as const;
  if (photo) {
    try {
      await ctx.replyWithPhoto(photo, { caption: text, ...extra });
      return;
    } catch (error) {
      // Telegram fetches the picture itself and may refuse it. The text is what matters.
      if (!(error instanceof GrammyError) || error.error_code !== 400) throw error;
    }
  }

  const plain = { ...extra, link_preview_options: { is_disabled: true } };
  const message = ctx.callbackQuery?.message;
  if (!photo && message && "text" in message) {
    try {
      await ctx.editMessageText(text, plain);
      return;
    } catch (error) {
      if (!(error instanceof GrammyError) || error.error_code !== 400) throw error;
      // The same button twice: nothing new was shown, so nothing was seen again.
      if (error.description.includes("message is not modified")) {
        delete ctx.did?.seen;
        return;
      }
      // Too old to be changed: a new message instead.
    }
  }
  await ctx.reply(text, plain);
}
