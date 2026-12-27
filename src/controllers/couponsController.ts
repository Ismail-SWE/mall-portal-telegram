import type { Request, RequestHandler } from "express";
import { type Lang, messages } from "../i18n/index.js";
import { readCookie } from "../lib/readCookie.js";
import { showCode } from "../lib/couponCode.js";
import { NO_STATS } from "../middleware/stats.js";
import { personOf } from "../middleware/telegramPerson.js";
import { Store } from "../models/index.js";
import { claimCoupon, readCoupons } from "../services/couponService.js";
import { findMall } from "../services/mallService.js";
import { shortDay, timeLeft } from "./present.js";

const OBJECT_ID = /^[0-9a-f]{24}$/;
const clock = new Intl.DateTimeFormat("ru", { timeStyle: "short", timeZone: "Asia/Tashkent" });

/* The page. The same for everybody: whose coupons they are is asked by public/js/coupons.js. */

export const showCoupons: RequestHandler = (req, res) => {
  const t = res.locals.t as (typeof messages)["uz"];
  const promotion = String(req.query.promotion ?? "");
  // With a chosen promotion the bot gives the coupon at once; without one the page explains the way to it.
  const chosen = OBJECT_ID.test(promotion);
  const bot = res.locals.mallTelegram as string | undefined;
  res.set("X-Robots-Tag", "noindex").render("coupons", {
    title: `${t.coupons.title} | ${t.site.name}`,
    section: { promotions: true },
    links: null,
    mine: true,
    bot,
    chosen,
    botUrl: bot && `${bot}?start=${chosen ? `c_${promotion}` : "coupons"}`,
  });
};

/* The answers for the script of the page */

const langOf = (req: Request): Lang => (req.query.lang === "ru" ? "ru" : "uz");

type Mine = Awaited<ReturnType<typeof readCoupons>>[number];
type Place = { _id: Mine["_id"]; slug: string; name: { uz: string; ru: string }; workingHours?: { uz: string; ru: string } | null; floorId: { name: { uz: string; ru: string } } };

function view(coupon: Mine, place: Place | undefined, mallHours: string | undefined, lang: Lang, now: Date) {
  const t = messages[lang].coupons;
  const { campaign, state, expiresAt } = coupon;
  const lastDay = shortDay(new Date(expiresAt.getTime() - 1), lang);
  const note = {
    active: () => timeLeft(now, expiresAt, lang),
    used: () => t.used.replace("{time}", `${shortDay(coupon.used!.at, lang)}, ${clock.format(coupon.used!.at)}`),
    expired: () => t.expired.replace("{date}", lastDay),
    cancelled: () => t.cancelled,
  }[state]();
  const hours = (place?.workingHours?.[lang] ?? mallHours) || "";
  return {
    id: String(coupon._id),
    state,
    stateName: t.states[state],
    note,
    // The digits beside the code are made from the key on the phone, so they change also without internet.
    ...(state === "active" && { code: coupon.code, key: coupon.key }),
    shownCode: showCode(coupon.code),
    discount: campaign.discountPercent ? `−${campaign.discountPercent}%` : "",
    title: campaign.title[lang],
    terms: campaign.terms[lang],
    rules: campaign.rules?.[lang] ?? "",
    until: t.until.replace("{date}", lastDay),
    store: campaign.storeName?.[lang] ?? messages[lang].site.name,
    // "1-qavat, har kuni 10:00–22:00"
    place: place ? [place.floorId.name[lang], hours.charAt(0).toLowerCase() + hours.slice(1)].filter(Boolean).join(", ") : hours,
    slug: place?.slug ?? "",
    mapUrl: place ? `/${lang}/map?store=${place.slug}` : "",
  };
}

async function mine(telegramId: number, lang: Lang) {
  const now = new Date();
  const coupons = await readCoupons(telegramId, now);
  const [places, mall] = await Promise.all([
    // A hidden or deleted store has no page and no place on the map any more; its coupon is still shown.
    Store.find({ _id: { $in: coupons.map(({ campaign }) => campaign.storeId) }, isActive: true })
      .select("slug name workingHours floorId").populate<{ floorId: Place["floorId"] }>("floorId", "name").lean(),
    findMall(),
  ]);
  return {
    now: now.getTime(),
    coupons: coupons.map((coupon) => view(coupon, (places as Place[]).find(({ _id }) => coupon.campaign.storeId?.equals(_id)), mall?.workingHours?.[lang], lang, now)),
  };
}

export const listMine: RequestHandler = async (req, res) => {
  res.json(await mine(personOf(res), langOf(req)));
};

export const claimOne: RequestHandler = async (req, res) => {
  const promotionId = String(req.body?.promotionId ?? "");
  if (!OBJECT_ID.test(promotionId)) return void res.status(400).json({ error: 400 });
  const lang = langOf(req);
  const telegramId = personOf(res);
  const claim = await claimCoupon(promotionId, { telegramId, channel: "miniapp", lang, counted: readCookie(req, NO_STATS) !== "1" });
  res.json({ result: claim.result, id: "couponId" in claim ? String(claim.couponId) : undefined, ...(await mine(telegramId, lang)) });
};
