import { createHmac, randomUUID } from "node:crypto";
import mongoose, { type ClientSession, type Types } from "mongoose";
import { couponSecret, couponsMode } from "../config/env.js";
import { requireDb } from "../db.js";
import type { Lang } from "../i18n/index.js";
import { isLivePin, newCode, newKey } from "../lib/couponCode.js";
import { sameText } from "../lib/sameText.js";
import { Cashier, Coupon, CouponCampaign, CouponHolder, Promotion } from "../models/index.js";
import { forgetPages } from "./pageCache.js";
import { activeFilter, findActivePromotions } from "./promotionService.js";

// All rules of the coupons. The site, the bot and the tills ask only here (docs/ARCHITECTURE.md, 5.9).

const DAY_MS = 24 * 60 * 60 * 1000;
const KEEP_MONTHS = 13;
// So long the "one for each person" mark stays after the campaign.
export const HOLD_DAYS = 30;
// Under many requests at the same moment MongoDB makes some of them wait and try again. After this they are given up.
const TIME_MS = 8000;
// So long a cashier can take back the own mistake. Later only the admin.
export const UNDO_MINUTES = 10;
// The time between the check and "confirm": the cashier reads the terms and looks at the purchase.
const TICKET_MINUTES = 10;

export type Till = { _id: Types.ObjectId; storeId: Types.ObjectId };

// The unique rules have to exist before the first record: without them two taps could give two coupons.
let ready: Promise<unknown> | null = null;
export async function prepareCoupons(): Promise<void> {
  await requireDb();
  ready ??= Promise.all([CouponCampaign, Coupon, CouponHolder, Cashier].map(async (model: mongoose.Model<any>) => {
    await model.createCollection();
    await model.createIndexes();
  })).catch((error: unknown) => {
    ready = null;
    throw error;
  });
  await ready;
}

async function transaction<T>(work: (session: ClientSession) => Promise<T>): Promise<T> {
  await prepareCoupons();
  const session = await mongoose.startSession({ defaultTimeoutMS: TIME_MS });
  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
}

const isDuplicate = (error: unknown, field: string) => {
  const { code, keyPattern } = (error ?? {}) as { code?: unknown; keyPattern?: object };
  return code === 11000 && Boolean(keyPattern && field in keyPattern);
};

// When MongoDB deletes the records of a campaign that ends at this moment.
export function purgeTimes(useUntil: Date) {
  const coupon = new Date(useUntil);
  coupon.setUTCMonth(coupon.getUTCMonth() + KEEP_MONTHS);
  return { coupon, holder: new Date(useUntil.getTime() + HOLD_DAYS * DAY_MS) };
}

// Without the secret nobody can find out whose mark it is, not even by trying all Telegram numbers.
const holderKey = (campaignId: Types.ObjectId | string, telegramId: number) =>
  createHmac("sha256", couponSecret()).update(`holder:${campaignId}:${telegramId}`).digest("base64url");

/* Giving a coupon */

// Of these promotions the ones that still have a coupon for a new person.
export async function withCoupons(promotions: { _id: Types.ObjectId }[], now = new Date()): Promise<Set<string>> {
  if (couponsMode() !== "on" || promotions.length === 0) return new Set();
  const campaigns = await CouponCampaign.find({
    promotionId: { $in: promotions.map(({ _id }) => _id) }, status: "active", useUntil: { $gt: now }, $expr: { $lt: ["$issued", "$limit"] },
  }).select("promotionId").lean();
  return new Set(campaigns.map(({ promotionId }) => String(promotionId)));
}

// The addresses of the stores where a new person can get one now.
export async function storesWithCoupons(): Promise<Set<string>> {
  if (couponsMode() !== "on") return new Set();
  const promotions = await findActivePromotions();
  const coupons = await withCoupons(promotions);
  return new Set(promotions.flatMap(({ _id, storeId }) => (storeId && coupons.has(String(_id)) ? storeId.slug : [])));
}

export type Person = { telegramId: number; channel: "miniapp" | "bot"; lang: Lang; counted: boolean };
export type Claim =
  | { result: "new" | "same"; couponId: Types.ObjectId }
  // none: no coupons here (any more). over: all are given. deleted: had one and asked to be forgotten.
  | { result: "none" | "over" | "deleted" };

// The person who already has the coupon gets the same one again, also when no new ones are given.
export async function claimCoupon(promotionId: string, person: Person, now = new Date()): Promise<Claim> {
  await prepareCoupons();
  const campaign = await CouponCampaign.findOne({ promotionId: { $eq: promotionId } }).select("_id").lean();
  if (!campaign) return { result: "none" };
  const key = holderKey(campaign._id, person.telegramId);

  for (let attempt = 1; ; attempt++) {
    const had = await findHeld(key);
    if (had) return had;
    if (couponsMode() !== "on") return { result: "none" };
    try {
      const claim = await transaction((session) => giveCoupon(campaign._id, key, person, now, session));
      if (claim.result === "new" && claim.last) await forgetPages();
      // A second tap at the same moment may have taken the last one, for this same person.
      return claim.result === "new" ? { result: "new", couponId: claim.couponId } : ((await findHeld(key)) ?? claim);
    } catch (error) {
      // The other tap was quicker (_id), or the new code exists already (code): begin again.
      if (attempt < 4 && (isDuplicate(error, "_id") || isDuplicate(error, "code"))) continue;
      throw error;
    }
  }
}

async function findHeld(key: string): Promise<Claim | null> {
  const holder = await CouponHolder.findById(key).lean();
  if (!holder) return null;
  return holder.couponId ? { result: "same", couponId: holder.couponId } : { result: "deleted" };
}

// The counter, the mark of the person and the coupon: all three are saved or none.
async function giveCoupon(campaignId: Types.ObjectId, key: string, person: Person, now: Date, session: ClientSession) {
  const campaign = await CouponCampaign.findOneAndUpdate(
    { _id: campaignId, status: "active", useUntil: { $gt: now }, $expr: { $lt: ["$issued", "$limit"] } },
    { $inc: { issued: 1 } },
    { session, returnDocument: "after", timestamps: false },
  ).lean();
  if (!campaign) {
    const full = await CouponCampaign.exists({ _id: campaignId, status: "active", useUntil: { $gt: now } }).session(session);
    return { result: full ? ("over" as const) : ("none" as const) };
  }
  // Not begun, over, or hidden together with its store: shoppers do not see it, so there is no new coupon either.
  const shown = await Promotion.exists({ _id: campaign.promotionId, ...(await activeFilter(now)) }).session(session);
  if (!shown) {
    // The counter was raised above; without this the transaction would keep it.
    await CouponCampaign.updateOne({ _id: campaignId }, { $inc: { issued: -1 } }, { session, timestamps: false });
    return { result: "none" as const };
  }
  const purge = purgeTimes(campaign.useUntil);
  const couponId = new mongoose.Types.ObjectId();
  await CouponHolder.create([{ _id: key, campaignId, couponId, purgeAt: purge.holder }], { session });
  await Coupon.create(
    [{
      _id: couponId, code: newCode(), key: newKey(), campaignId, storeId: campaign.storeId, channel: person.channel, lang: person.lang,
      counted: person.counted, issuedAt: now, expiresAt: campaign.useUntil, purgeAt: purge.coupon,
    }],
    { session },
  );
  return { result: "new" as const, couponId, last: campaign.issued >= campaign.limit };
}

/* The coupons of a person */

export type CouponState = "active" | "used" | "cancelled" | "expired";
export const stateOf = (coupon: { status: "active" | "used" | "cancelled"; expiresAt: Date }, now = new Date()): CouponState =>
  coupon.status === "active" && coupon.expiresAt <= now ? "expired" : coupon.status;

// The marks of this person in all campaigns whose marks still exist.
async function heldBy(telegramId: number, now: Date, session: ClientSession | null = null) {
  const living = await CouponCampaign.find({ useUntil: { $gt: new Date(now.getTime() - HOLD_DAYS * DAY_MS) } }).select("_id").session(session).lean();
  return CouponHolder.find({ _id: { $in: living.map(({ _id }) => holderKey(_id, telegramId)) }, couponId: { $exists: true } }).session(session).lean();
}

// Active ones first (the one that ends soonest at the top), then the others, newest first.
// The key of the changing digits only for active ones: nobody else needs it.
export async function readCoupons(telegramId: number, now = new Date()) {
  // Only reads, so nothing has to be made for it: /delete asks this also while the coupons were never switched on.
  await requireDb();
  const held = await heldBy(telegramId, now);
  const [coupons, campaigns] = await Promise.all([
    Coupon.find({ _id: { $in: held.map(({ couponId }) => couponId) } }).select("+key").lean(),
    CouponCampaign.find({ _id: { $in: held.map(({ campaignId }) => campaignId) } }).lean(),
  ]);
  return coupons
    .map((coupon) => {
      const state = stateOf(coupon, now);
      const campaign = campaigns.find(({ _id }) => _id.equals(coupon.campaignId))!;
      return { ...coupon, key: state === "active" ? coupon.key : undefined, state, campaign };
    })
    .sort((a, b) => {
      if ((a.state === "active") !== (b.state === "active")) return a.state === "active" ? -1 : 1;
      return a.state === "active" ? a.expiresAt.getTime() - b.expiresAt.getTime() : b.issuedAt.getTime() - a.issuedAt.getTime();
    });
}

export async function countActiveCoupons(telegramId: number, now = new Date()): Promise<number> {
  return (await readCoupons(telegramId, now)).filter(({ state }) => state === "active").length;
}

// /delete: unused coupons are cancelled, and nothing leads from the person to any coupon any more. The marks stay until their day,
// or the same person could take, use and forget coupons without end (docs/decisions.md, 2026-12-27).
export async function forgetPerson(telegramId: number, now = new Date()): Promise<void> {
  await transaction(async (session) => {
    const held = await heldBy(telegramId, now, session);
    if (held.length === 0) return;
    const coupons = { _id: { $in: held.map(({ couponId }) => couponId) } };
    await Coupon.updateMany({ ...coupons, status: "active" }, { $set: { status: "cancelled" } }, { session });
    // Without its key nobody can show a coupon again, also when its use is taken back later.
    await Coupon.updateMany(coupons, { $unset: { key: 1 } }, { session });
    await CouponHolder.updateMany({ _id: { $in: held.map(({ _id }) => _id) } }, { $unset: { couponId: 1 } }, { session });
  });
}

/* At the till */

export type Refusal =
  // unknown: no such code. old: a picture of the coupon, or slow typing. store: belongs to another store.
  "unknown" | "old" | "store" | "expired" | "cancelled" | "used" | "undone";

// What the cashier may see. Never whose coupon it is.
export type Checked =
  | { ok: true; ticket: string; coupon: Awaited<ReturnType<typeof describe>> }
  | { ok: false; why: Refusal; usedAt?: Date };

const ownStore = (cashier: Till) => ({ $in: [cashier.storeId, null] });
const describe = async (coupon: { code: string; campaignId: Types.ObjectId; expiresAt: Date }) => {
  const campaign = await CouponCampaign.findById(coupon.campaignId).select("title terms rules discountPercent").lean();
  return { code: coupon.code, expiresAt: coupon.expiresAt, campaign: campaign! };
};

// Looks only; the coupon is not used by this. The ticket says "this cashier has just seen the living coupon" and carries the number of
// the operation, so that pressing "confirm" twice is one operation.
export async function checkCoupon(cashier: Till, code: string, pin: string, now = new Date()): Promise<Checked> {
  await prepareCoupons();
  const coupon = await Coupon.findOne({ code: { $eq: code } }).select("+key").lean();
  if (!coupon) return { ok: false, why: "unknown" };
  // Another store learns nothing more about it.
  if (coupon.storeId && !coupon.storeId.equals(cashier.storeId)) return { ok: false, why: "store" };
  const state = stateOf(coupon, now);
  if (state === "used") return { ok: false, why: "used", usedAt: coupon.used!.at };
  if (state !== "active") return { ok: false, why: state };
  if (!coupon.key || !isLivePin(coupon.key, pin, now.getTime())) return { ok: false, why: "old" };
  const content = `${coupon._id}.${randomUUID()}.${now.getTime() + TICKET_MINUTES * 60_000}`;
  return { ok: true, ticket: `${content}.${signTicket(cashier, content)}`, coupon: await describe(coupon) };
}

const signTicket = (cashier: Till, content: string) => createHmac("sha256", couponSecret()).update(`ticket:${cashier._id}:${content}`).digest("base64url");

function readTicket(cashier: Till, ticket: string) {
  const match = /^(([0-9a-f]{24})\.([0-9a-f-]{36})\.(\d{13}))\.([\w-]{43})$/.exec(ticket);
  if (!match || !sameText(signTicket(cashier, match[1]!), match[5]!)) return null;
  return { couponId: match[2]!, op: match[3]!, until: Number(match[4]) };
}

const redeemedNow = async (coupon: Parameters<typeof describe>[0] & Parameters<typeof canUndo>[0] & { _id: Types.ObjectId; used?: { at: Date } | null }, now: Date) => ({
  ok: true as const, couponId: coupon._id, code: coupon.code, usedAt: coupon.used!.at, canUndo: canUndo(coupon, now), campaign: (await describe(coupon)).campaign,
});

export type Redeemed = Awaited<ReturnType<typeof redeemedNow>> | { ok: false; why: Refusal; usedAt?: Date };

// One update with every condition in it: of two tills at the same moment only one finds an active coupon.
export async function redeemCoupon(cashier: Till, ticket: string, now = new Date()): Promise<Redeemed> {
  await prepareCoupons();
  const read = readTicket(cashier, ticket);
  if (!read) return { ok: false, why: "unknown" };
  const { couponId, op, until } = read;
  if (until > now.getTime()) {
    const used = await Coupon.findOneAndUpdate(
      // A request that was taken back must not come true when its repeat arrives late.
      { _id: couponId, status: "active", storeId: ownStore(cashier), expiresAt: { $gt: now }, "undone.op": { $ne: op } },
      { $set: { status: "used", used: { at: now, storeId: cashier.storeId, cashierId: cashier._id, op } } },
      { returnDocument: "after" },
    ).lean();
    if (used) return redeemedNow(used, now);
  }
  // Not this time. Perhaps it was this same request before, and only the answer was lost on the way.
  const coupon = await Coupon.findById(couponId).lean();
  if (!coupon) return { ok: false, why: "unknown" };
  if (coupon.used?.op === op) return redeemedNow(coupon, now);
  if (coupon.undone?.some((entry) => entry.op === op)) return { ok: false, why: "undone" };
  const state = stateOf(coupon, now);
  if (state === "used") return { ok: false, why: "used", usedAt: coupon.used!.at };
  return { ok: false, why: state === "active" ? "old" : state };
}

const canUndo = (coupon: { used?: { at: Date } | null; undone?: unknown[] | null }, now: Date) =>
  Boolean(coupon.used && !coupon.undone?.length && now.getTime() - coupon.used.at.getTime() < UNDO_MINUTES * 60_000);

// Takes the use of a coupon back: it is active again, or cancelled when the whole campaign was cancelled meanwhile.
// A cashier: only the own operation, once for each coupon, within 10 minutes. Returns null when that is not allowed (any more).
// "session" when it is a part of a larger change (the admin with a record in the history).
export async function undoCoupon(by: { cashier: Till } | "admin", couponId: string, now = new Date(), session?: ClientSession) {
  const work = async (session: ClientSession) => {
    const coupon = await Coupon.findOne({ _id: couponId, status: "used" }).select("+key").session(session).lean();
    if (!coupon?.used) return null;
    if (by !== "admin" && (!coupon.used.cashierId.equals(by.cashier._id) || !canUndo(coupon, now))) return null;
    // Writes to the campaign too: cancelling all its coupons at the same moment then waits for this, or this for that.
    const campaign = await CouponCampaign.findByIdAndUpdate(coupon.campaignId, { $inc: { __v: 1 } }, { session, returnDocument: "after", timestamps: false }).lean();
    const { at: usedAt, cashierId, op } = coupon.used;
    const { modifiedCount } = await Coupon.updateOne(
      { _id: coupon._id, status: "used", "used.op": op },
      {
        // No key: the owner asked to be forgotten meanwhile.
        $set: { status: campaign?.status === "cancelled" || !coupon.key ? "cancelled" : "active" },
        $unset: { used: 1 },
        $push: { undone: { at: now, by: by === "admin" ? "admin" : "cashier", usedAt, cashierId, op } },
      },
      { session },
    );
    return modifiedCount ? { code: coupon.code, campaignId: coupon.campaignId } : null;
  };
  return session ? work(session) : transaction(work);
}

// This cashier has just taken it back, and nobody has used it since.
export async function wasUndone(cashier: Till, couponId: string, now = new Date()): Promise<boolean> {
  const coupon = await Coupon.findOne({ _id: couponId, status: { $ne: "used" } }).lean();
  const last = coupon?.undone?.at(-1);
  return Boolean(last && last.by === "cashier" && last.cashierId.equals(cashier._id) && now.getTime() - last.at.getTime() < UNDO_MINUTES * 60_000);
}

const HISTORY = 50;

// What this cashier has confirmed, newest first, and what can still be taken back.
export async function readHistory(cashier: Till, now = new Date()) {
  await prepareCoupons();
  const coupons = await Coupon.find({ "used.cashierId": cashier._id }).sort({ "used.at": -1 }).limit(HISTORY).lean();
  const campaigns = await CouponCampaign.find({ _id: { $in: coupons.map(({ campaignId }) => campaignId) } }).select("title discountPercent").lean();
  return coupons.map((coupon) => ({
    id: coupon._id,
    code: coupon.code,
    usedAt: coupon.used!.at,
    campaign: campaigns.find(({ _id }) => _id.equals(coupon.campaignId))!,
    canUndo: canUndo(coupon, now),
  }));
}
