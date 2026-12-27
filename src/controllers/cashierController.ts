import type { RequestHandler, Response } from "express";
import { z } from "zod";
import { adminSecrets } from "../config/env.js";
import type { Lang, messages } from "../i18n/index.js";
import { readCode, showCode } from "../lib/couponCode.js";
import { daysBetween, tashkentDay } from "../lib/tashkentTime.js";
import { cashierOf, clearCashierCookie, setCashierCookie, setCashierLanguage } from "../middleware/cashierSession.js";
import { countTillLogin, giveBackTillLogin, giveBackTry, mayTryCode } from "../middleware/rateLimit.js";
import { endShift, loginCashier } from "../services/cashierService.js";
import { checkCoupon, readHistory, redeemCoupon, type Refusal, undoCoupon, wasUndone } from "../services/couponService.js";
import { shortDay } from "./present.js";

const texts = (res: Response) => (res.locals.t as (typeof messages)["uz"]).cashier;
const langOf = (res: Response) => res.locals.lang as Lang;
const time = new Intl.DateTimeFormat("ru", { timeStyle: "short", timeZone: "Asia/Tashkent" });

function dayName(res: Response, moment: Date, now = new Date()) {
  const ago = daysBetween(moment, now);
  return ago === 0 ? texts(res).today : ago === 1 ? texts(res).yesterday : shortDay(moment, langOf(res));
}
const momentName = (res: Response, moment: Date) => `${dayName(res, moment)}, ${time.format(moment)}`;

/* Login */

const loginForm = z.object({ login: z.string().trim().toLowerCase().min(1).max(40), password: z.string().min(1).max(60) });

export const chooseLanguage: RequestHandler = (req, res) => {
  setCashierLanguage(req, res, req.params.lang === "ru" ? "ru" : "uz");
  res.redirect(303, "/cashier");
};

export const showLogin: RequestHandler = (_req, res) => {
  if (res.locals.cashier) return res.redirect(302, "/cashier");
  res.render("cashier/login", { layout: "cashier" });
};

export const sendLogin: RequestHandler = async (req, res) => {
  const form = loginForm.safeParse(req.body).data;
  if (form) {
    await countTillLogin(req, res);
    const token = await loginCashier(form.login, form.password, adminSecrets()!.jwt);
    if (token) {
      await giveBackTillLogin(req);
      setCashierCookie(req, res, token);
      return res.redirect(303, "/cashier");
    }
  }
  res.status(401).render("cashier/login", { layout: "cashier", failed: true, login: form?.login });
};

export const sendLogout: RequestHandler = async (req, res) => {
  await endShift(String(cashierOf(res)._id));
  clearCashierCookie(req, res);
  res.redirect(303, "/cashier/login");
};

/* The coupon: look, then confirm */

type Extra = { notice?: string; problem?: string; typed?: string };
const scan = (res: Response, extra: Extra = {}) => res.render("cashier/scan", { layout: "cashier", tab: { scan: true }, ...extra });

export const showScan: RequestHandler = (_req, res) => scan(res);

function refuse(res: Response, why: Refusal, more: { usedAt?: Date; code?: string } = {}) {
  const [heading, text] = texts(res).refused[why] as [string, string];
  res.status(409).render("cashier/refused", {
    layout: "cashier", heading, text: text.replace("{time}", more.usedAt ? momentName(res, more.usedAt) : ""), code: more.code && showCode(more.code),
  });
}

export const sendCode: RequestHandler = async (req, res) => {
  const typed = String(req.body.code ?? "").slice(0, 40);
  const read = readCode(typed);
  if (!read) return void scan(res.status(422), { problem: texts(res).wrong, typed });
  const cashier = cashierOf(res);
  if (!(await mayTryCode(String(cashier._id)))) {
    const [heading, text] = texts(res).tooMany;
    return res.status(429).render("cashier/refused", { layout: "cashier", heading, text });
  }
  const checked = await checkCoupon(cashier, read.code, read.pin);
  // Only guesses are counted. The coupon of another store or a used one is a true code.
  if (checked.ok || (checked.why !== "unknown" && checked.why !== "old")) await giveBackTry(String(cashier._id));
  if (!checked.ok) return refuse(res, checked.why, { usedAt: checked.usedAt, code: read.code });

  const lang = langOf(res);
  const { campaign, code, expiresAt } = checked.coupon;
  res.render("cashier/confirm", {
    layout: "cashier",
    ticket: checked.ticket,
    code: showCode(code),
    discount: campaign.discountPercent && `−${campaign.discountPercent}%`,
    title: campaign.title[lang],
    terms: campaign.terms[lang],
    rules: campaign.rules?.[lang],
    until: texts(res).until.replace("{date}", shortDay(new Date(expiresAt.getTime() - 1), lang)),
  });
};

export const sendRedeem: RequestHandler = async (req, res) => {
  const redeemed = await redeemCoupon(cashierOf(res), String(req.body.ticket ?? "").slice(0, 300));
  if (!redeemed.ok) return refuse(res, redeemed.why, { usedAt: redeemed.usedAt });
  const { discountPercent, title } = redeemed.campaign;
  const t = texts(res);
  res.render("cashier/done", {
    layout: "cashier",
    give: discountPercent ? t.give.replace("{discount}", `−${discountPercent}%`) : t.giveOffer.replace("{title}", () => title[langOf(res)]),
    at: time.format(redeemed.usedAt),
    code: showCode(redeemed.code),
    id: redeemed.canUndo && redeemed.couponId,
  });
};

export const sendUndo: RequestHandler = async (req, res) => {
  const id = String(req.body.couponId ?? "");
  const cashier = cashierOf(res);
  // The second one: pressed again because the first answer was lost on the way.
  const undone = /^[0-9a-f]{24}$/.test(id) && ((await undoCoupon({ cashier }, id)) ?? (await wasUndone(cashier, id)));
  if (undone) return void scan(res, { notice: texts(res).undone });
  scan(res.status(409), { problem: texts(res).undoLate });
};

export const showHistory: RequestHandler = async (_req, res) => {
  const lang = langOf(res);
  const days: { title: string; day: string; entries: object[] }[] = [];
  for (const entry of await readHistory(cashierOf(res))) {
    const day = tashkentDay(entry.usedAt);
    if (days.at(-1)?.day !== day) days.push({ day, title: dayName(res, entry.usedAt), entries: [] });
    days.at(-1)!.entries.push({
      id: entry.canUndo && entry.id,
      time: time.format(entry.usedAt),
      name: [entry.campaign.discountPercent && `−${entry.campaign.discountPercent}%`, entry.campaign.title[lang]].filter(Boolean).join(", "),
      code: showCode(entry.code),
    });
  }
  res.render("cashier/history", { layout: "cashier", tab: { history: true }, days });
};
