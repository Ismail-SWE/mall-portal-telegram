import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { connectDb } from "../../src/db.js";
import { Coupon, CouponCampaign, CouponHolder, Promotion, Store } from "../../src/models/index.js";
import { checkCoupon, claimCoupon, forgetPerson, HOLD_DAYS, readCoupons, readHistory, redeemCoupon, undoCoupon } from "../../src/services/couponService.js";
import { claimed, DAY, livePin, newCampaign, person, switchCoupons, ticketFor } from "../helpers/coupons.js";
import { startTestDb } from "../helpers/db.js";

let stop: () => Promise<void>;
let nike: { _id: mongoose.Types.ObjectId; storeId: mongoose.Types.ObjectId };
let nike2: typeof nike;
let gucci: typeof nike;

beforeAll(async () => {
  switchCoupons();
  stop = await startTestDb();
  await connectDb();
  await seedDemo();
  const till = async (slug: string) => ({ _id: new mongoose.Types.ObjectId(), storeId: (await Store.findOne({ slug }).orFail())._id });
  [nike, nike2, gucci] = [await till("nike"), await till("nike"), await till("gucci")];
});
afterAll(async () => stop());
beforeEach(() => switchCoupons());

const results = (list: { result: string }[]) => Object.fromEntries(["new", "same", "over", "none", "deleted"].map((name) => [name, list.filter(({ result }) => result === name).length]));

describe("giving a coupon", () => {
  it("gives one coupon to a person, and the same one again", async () => {
    const { id } = await newCampaign();
    const first = await claimCoupon(id, person(1));
    const again = await claimCoupon(id, person(1, { channel: "bot", lang: "ru" }));
    expect(first.result).toBe("new");
    expect(again).toEqual({ ...first, result: "same" });
    expect(await claimCoupon(id, person(2))).toMatchObject({ result: "new" });
  });

  it("gives never more than the limit, also to 150 people at the same moment", async () => {
    const { id, campaign } = await newCampaign({ limit: 40 });
    const answers = await Promise.all(Array.from({ length: 150 }, (_, i) => claimCoupon(id, person(1000 + i))));
    expect(results(answers)).toEqual({ new: 40, over: 110, same: 0, none: 0, deleted: 0 });
    expect(await Coupon.countDocuments({ campaignId: campaign._id })).toBe(40);
    expect(await CouponHolder.countDocuments({ campaignId: campaign._id })).toBe(40);
    expect(await CouponCampaign.findById(campaign._id)).toMatchObject({ issued: 40 });
  });

  it("gives one coupon for 30 taps at the same moment, also when it is the last one", async () => {
    const { id, campaign } = await newCampaign({ limit: 1 });
    const answers = await Promise.all(Array.from({ length: 30 }, () => claimCoupon(id, person(7))));
    expect(results(answers)).toEqual({ new: 1, same: 29, over: 0, none: 0, deleted: 0 });
    expect(await CouponCampaign.findById(campaign._id)).toMatchObject({ issued: 1 });
  });

  it("gives nothing without a campaign, after its end, while it is paused, and when the promotion or the store is hidden", async () => {
    expect(await claimCoupon(String(new mongoose.Types.ObjectId()), person(1))).toEqual({ result: "none" });
    const { id, campaign, promotion } = await newCampaign({ store: "adidas" });
    const refused = async () => expect(await claimCoupon(id, person(2))).toEqual({ result: "none" });

    await CouponCampaign.updateOne({ _id: campaign._id }, { status: "paused" });
    await refused();
    await CouponCampaign.updateOne({ _id: campaign._id }, { status: "active", useUntil: new Date() });
    await refused();
    await CouponCampaign.updateOne({ _id: campaign._id }, { useUntil: promotion.endsAt });
    await Promotion.updateOne({ _id: promotion._id }, { isActive: false });
    await refused();
    await Promotion.updateOne({ _id: promotion._id }, { isActive: true });
    await Store.updateOne({ slug: "adidas" }, { isActive: false });
    await refused();
    await Store.updateOne({ slug: "adidas" }, { isActive: true });
    expect(await CouponCampaign.findById(campaign._id)).toMatchObject({ issued: 0 });
    expect((await claimCoupon(id, person(2))).result).toBe("new");
  });

  it("in the state 'redeem' gives no new coupons, but shows and takes the given ones", async () => {
    const { id } = await newCampaign();
    const coupon = await claimed(id, 1);
    switchCoupons("redeem");
    expect(await claimCoupon(id, person(1))).toMatchObject({ result: "same" });
    expect(await claimCoupon(id, person(2))).toEqual({ result: "none" });
    expect(await redeemCoupon(nike, await ticketFor(nike, coupon))).toMatchObject({ ok: true });
  });
});

describe("at the till", () => {
  it("looks without using, and then uses once", async () => {
    const { id } = await newCampaign();
    const coupon = await claimed(id, 1);
    const checked = await checkCoupon(nike, coupon.code, livePin(coupon));
    expect(checked).toMatchObject({ ok: true, coupon: { code: coupon.code, campaign: { title: { uz: "Sinov 20%" }, discountPercent: 20 } } });
    expect(await Coupon.findById(coupon._id)).toMatchObject({ status: "active" });

    expect(await redeemCoupon(nike, (checked as { ticket: string }).ticket)).toMatchObject({ ok: true, code: coupon.code });
    expect(await Coupon.findById(coupon._id)).toMatchObject({ status: "used", used: { storeId: nike.storeId, cashierId: nike._id } });
    expect(await checkCoupon(nike2, coupon.code, livePin(coupon))).toMatchObject({ ok: false, why: "used" });
  });

  it("lets only one of two tills through, for 60 coupons at the same moment", async () => {
    const { id } = await newCampaign();
    const coupons = [];
    for (let i = 0; i < 60; i++) coupons.push(await claimed(id, 2000 + i));
    const answers = await Promise.all(
      coupons.map(async (coupon) => {
        const tickets = await Promise.all([ticketFor(nike, coupon), ticketFor(nike2, coupon)]);
        return Promise.all([redeemCoupon(nike, tickets[0]), redeemCoupon(nike2, tickets[1])]);
      }),
    );
    for (const pair of answers) expect(pair.map(({ ok }) => ok).sort()).toEqual([false, true]);
    for (const pair of answers) expect(pair.find(({ ok }) => !ok)).toMatchObject({ why: "used" });
  });

  it("answers a repeated request with the same yes: the first answer may have been lost on the way", async () => {
    const { id } = await newCampaign();
    const ticket = await ticketFor(nike, await claimed(id, 1));
    const answers = await Promise.all(Array.from({ length: 10 }, () => redeemCoupon(nike, ticket)));
    expect(new Set(answers.map((answer) => JSON.stringify(answer))).size).toBe(1);
    expect(answers[0]).toMatchObject({ ok: true });
    // Also after the ticket itself is too old.
    expect(await redeemCoupon(nike, ticket, new Date(Date.now() + 60 * 60_000))).toMatchObject({ ok: true });
  });

  it("refuses another store, an old picture, an unknown code, an expired and a cancelled coupon", async () => {
    const { id, campaign } = await newCampaign();
    const coupon = await claimed(id, 1);
    expect(await checkCoupon(gucci, coupon.code, livePin(coupon))).toEqual({ ok: false, why: "store" });
    expect(await checkCoupon(nike, coupon.code, livePin(coupon, Date.now() - 5 * 60_000))).toEqual({ ok: false, why: "old" });
    expect(await checkCoupon(nike, "00000000", "0000")).toEqual({ ok: false, why: "unknown" });
    expect(await checkCoupon(nike, coupon.code, "0000", campaign.useUntil)).toEqual({ ok: false, why: "expired" });
    await Coupon.updateOne({ _id: coupon._id }, { status: "cancelled" });
    expect(await checkCoupon(nike, coupon.code, livePin(coupon))).toEqual({ ok: false, why: "cancelled" });
  });

  it("needs a ticket of this cashier, unchanged and not too old, and asks for everything again when the coupon is used", async () => {
    const { id } = await newCampaign();
    const coupon = await claimed(id, 1);
    const ticket = await ticketFor(nike, coupon);
    expect(await redeemCoupon(nike2, ticket)).toEqual({ ok: false, why: "unknown" });
    expect(await redeemCoupon(nike, ticket.replace(/^.{4}/, "0000"))).toEqual({ ok: false, why: "unknown" });
    expect(await redeemCoupon(nike, "")).toEqual({ ok: false, why: "unknown" });
    expect(await redeemCoupon(nike, ticket, new Date(Date.now() + 11 * 60_000))).toEqual({ ok: false, why: "old" });
    // Moved to another store after the check.
    expect(await redeemCoupon({ ...nike, storeId: gucci.storeId }, ticket)).toMatchObject({ ok: false });
    expect(await redeemCoupon(nike, ticket, new Date(Date.now() + 8 * DAY))).toMatchObject({ ok: false });
    expect(await Coupon.findById(coupon._id)).toMatchObject({ status: "active" });
  });

  it("takes a coupon of the whole mall in every store", async () => {
    const { id } = await newCampaign({ store: "" });
    expect(await redeemCoupon(gucci, await ticketFor(gucci, await claimed(id, 1)))).toMatchObject({ ok: true });
    expect(await redeemCoupon(nike, await ticketFor(nike, await claimed(id, 2)))).toMatchObject({ ok: true });
  });
});

describe("a mistake of the cashier", () => {
  const used = async (telegramId = 1) => {
    const { id, campaign } = await newCampaign();
    const coupon = await claimed(id, telegramId);
    const ticket = await ticketFor(nike, coupon);
    await redeemCoupon(nike, ticket);
    return { coupon, ticket, campaign, id: String(coupon._id) };
  };

  it("is taken back: the coupon works again, and a late repeat of the first request does not use it", async () => {
    const { coupon, ticket, id } = await used();
    expect((await readHistory(nike))[0]).toMatchObject({ code: coupon.code, canUndo: true });
    expect(await undoCoupon({ cashier: nike }, id)).toMatchObject({ code: coupon.code });
    expect(await redeemCoupon(nike, ticket)).toEqual({ ok: false, why: "undone" });
    const after = await Coupon.findById(id).lean();
    expect(after).toMatchObject({ status: "active", undone: [{ by: "cashier", cashierId: nike._id }] });
    expect(after!.used).toBeUndefined();
    expect(await redeemCoupon(nike, await ticketFor(nike, coupon))).toMatchObject({ ok: true });
    // Only once for each coupon.
    expect(await undoCoupon({ cashier: nike }, id)).toBeNull();
    expect(await undoCoupon("admin", id)).not.toBeNull();
  });

  it("cannot be taken back by another cashier or after 10 minutes", async () => {
    const { id } = await used();
    expect(await undoCoupon({ cashier: nike2 }, id)).toBeNull();
    expect(await undoCoupon({ cashier: nike }, id, new Date(Date.now() + 10 * 60_000))).toBeNull();
    expect(await Coupon.findById(id)).toMatchObject({ status: "used" });
  });

  it("is taken back once, also when the button is pressed ten times at once", async () => {
    const { id } = await used();
    const answers = await Promise.all(Array.from({ length: 10 }, () => undoCoupon({ cashier: nike }, id)));
    expect(answers.filter(Boolean)).toHaveLength(1);
    expect((await Coupon.findById(id))!.undone).toHaveLength(1);
  });

  it("does not bring a coupon back to life when the campaign was cancelled or the owner asked to be forgotten", async () => {
    const first = await used(1);
    await CouponCampaign.updateOne({ _id: first.campaign._id }, { status: "cancelled" });
    await undoCoupon({ cashier: nike }, first.id);
    expect(await Coupon.findById(first.id)).toMatchObject({ status: "cancelled" });

    const second = await used(77);
    await forgetPerson(77);
    await undoCoupon({ cashier: nike }, second.id);
    expect(await Coupon.findById(second.id)).toMatchObject({ status: "cancelled" });
  });
});

describe("the coupons of a person", () => {
  it("shows the own ones only, the active first, and the key of the digits only for active ones", async () => {
    const [a, b, c] = [await newCampaign({ days: 9 }), await newCampaign({ days: 3 }), await newCampaign()];
    for (const { id } of [a, b, c]) await claimed(id, 500);
    await claimed(a.id, 501);
    const spent = (await readCoupons(500)).find(({ campaign }) => campaign._id.equals(c.campaign._id))!;
    await redeemCoupon(nike, await ticketFor(nike, spent));
    const mine = await readCoupons(500);
    expect(mine.map(({ state, campaign }) => [state, String(campaign._id)])).toEqual([["active", String(b.campaign._id)], ["active", String(a.campaign._id)], ["used", String(c.campaign._id)]]);
    expect(mine.map(({ key }) => Boolean(key))).toEqual([true, true, false]);
    expect((await readCoupons(500, new Date(Date.now() + 5 * DAY))).map(({ state }) => state).sort()).toEqual(["active", "expired", "used"]);
    expect(await readCoupons(999)).toEqual([]);
  });

  it("never writes the Telegram number", async () => {
    const { id, campaign } = await newCampaign();
    await claimed(id, 9_876_543_210);
    const records = [await Coupon.find({ campaignId: campaign._id }).select("+key").lean(), await CouponHolder.find({ campaignId: campaign._id }).lean()];
    expect(JSON.stringify(records)).not.toContain("9876543210");
  });

  it("after /delete cancels the active ones, cuts every link and gives no second coupon", async () => {
    const [a, b] = [await newCampaign(), await newCampaign()];
    const [active, spent] = [await claimed(a.id, 600), await claimed(b.id, 600)];
    await redeemCoupon(nike, await ticketFor(nike, spent));
    await forgetPerson(600);
    expect(await Coupon.findById(active._id)).toMatchObject({ status: "cancelled" });
    // The shop gave a discount for it, so the record stays, without a person.
    expect(await Coupon.findById(spent._id)).toMatchObject({ status: "used" });
    expect(await CouponHolder.countDocuments({ couponId: { $in: [active._id, spent._id] } })).toBe(0);
    expect(await readCoupons(600)).toEqual([]);
    expect(await claimCoupon(a.id, person(600))).toEqual({ result: "deleted" });
    expect(await claimCoupon(b.id, person(600))).toEqual({ result: "deleted" });
    await forgetPerson(600);
    await forgetPerson(601);
  });

  it("does not let a coupon be used and forgotten at the same moment into a mixed state", async () => {
    const { id } = await newCampaign();
    for (let i = 0; i < 15; i++) {
      const coupon = await claimed(id, 700 + i);
      const ticket = await ticketFor(nike, coupon);
      const [redeemed] = await Promise.all([redeemCoupon(nike, ticket), forgetPerson(700 + i)]);
      expect((await Coupon.findById(coupon._id))!.status).toBe(redeemed.ok ? "used" : "cancelled");
    }
  });

  it("has a day for each record on which MongoDB deletes it", async () => {
    const { id, campaign } = await newCampaign();
    await claimed(id, 1);
    const holder = await CouponHolder.findOne({ campaignId: campaign._id }).orFail();
    expect(holder.purgeAt.getTime()).toBe(campaign.useUntil.getTime() + HOLD_DAYS * DAY);
    const coupon = await Coupon.findOne({ campaignId: campaign._id }).orFail();
    expect(coupon.purgeAt.getTime()).toBeGreaterThan(campaign.useUntil.getTime() + 390 * DAY);
    const rules = async (model: mongoose.Model<any>) => (await model.collection.indexes()).filter(({ expireAfterSeconds }) => expireAfterSeconds === 0).length;
    expect([await rules(Coupon), await rules(CouponHolder)]).toEqual([1, 1]);
  });
});
