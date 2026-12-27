import { type Request, type Response, Router } from "express";
import { couponsMode } from "../../config/env.js";
import { showCode } from "../../lib/couponCode.js";
import { HttpError } from "../../lib/httpError.js";
import { actor } from "../../middleware/adminSession.js";
import { readStores } from "../../services/contentService.js";
import { cancelCampaign, cancelOne, findCoupon, readCampaign, setGiving, undoByAdmin } from "../../services/couponAdmin.js";
import { readCashiers } from "../../services/cashierService.js";
import type { CouponState } from "../../services/couponService.js";
import { dayText, momentText, percent } from "./couponText.js";

// The coupons of one promotion: /admin/promotions/:id/coupons
export const couponsAdmin = Router({ mergeParams: true });

const ID = /^[0-9a-f]{24}$/;
const NOTICES: Record<string, string> = {
  paused: "Yangi kupon berilmaydi. Olinganlari ishlayveradi.",
  resumed: "Kupon berish davom etadi.",
  cancelled: "Kuponlar bekor qilindi.",
  undone: "Kupon yana faol bo'ldi.",
  one: "Kupon bekor qilindi.",
  nothing: "Hech narsa o'zgarmadi: kupon holati allaqachon boshqacha.",
};
const STATES: Record<CouponState, string> = { active: "Faol", used: "Ishlatilgan", cancelled: "Bekor qilingan", expired: "Muddati tugagan" };

const idOf = (req: Request) => {
  const { id } = req.params as { id: string };
  if (!ID.test(id)) throw new HttpError(404, "Not an id");
  return id;
};

function giving(campaign: { status: string; issued: number; limit: number; useUntil: Date }, now: Date) {
  if (campaign.status === "cancelled") return "Bekor qilingan";
  if (campaign.useUntil <= now) return "Muddati tugagan";
  if (campaign.status === "paused") return "To'xtatib turilgan";
  if (campaign.issued >= campaign.limit) return "Hammasi berildi";
  return couponsMode() === "on" ? "Kupon berilmoqda" : "Butun saytda to'xtatilgan";
}

couponsAdmin.get("/", async (req, res) => {
  const id = idOf(req);
  const now = new Date();
  const campaign = await readCampaign(id, now);
  if (!campaign) throw new HttpError(404, "No coupons here");
  const { counts } = campaign;
  const typed = String(req.query.code ?? "").slice(0, 30);
  // The changing digits are not needed here: the admin has no till.
  const code = typed.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1").slice(0, 8);
  const found = code && (await findCoupon(campaign._id, code, now));
  const [stores, cashiers] = found && (found.used || found.undone?.length) ? await Promise.all([readStores(), readCashiers(now)]) : [[], []];
  const who = (cashierId: unknown) => cashiers.find(({ _id }) => _id.equals(cashierId as never))?.name ?? "kassir";
  const state = giving(campaign, now);
  res.render("admin/coupons", {
    layout: "admin",
    title: campaign.title.uz,
    section: { promotions: true },
    promotionId: id,
    home: `/admin/promotions/${id}/coupons`,
    notice: Object.hasOwn(NOTICES, String(req.query.done)) ? NOTICES[String(req.query.done)] : undefined,
    figures: [
      { name: "Berilgan", number: campaign.issued, plain: `${campaign.limit} tadan` },
      { name: "Ishlatilgan", number: counts.used, plain: counts.all ? `berilganlarning ${percent(counts.used, counts.all)} i` : "" },
      { name: "Faol", number: counts.active },
      { name: "Muddati tugagan", number: counts.expired },
      { name: "Bekor qilingan", number: counts.cancelled },
    ],
    limit: campaign.limit,
    issued: campaign.issued,
    left: campaign.limit - campaign.issued,
    store: campaign.storeName?.uz ?? "Butun savdo markazi",
    discount: campaign.discountPercent && `−${campaign.discountPercent}%`,
    terms: campaign.terms.uz,
    rules: campaign.rules?.uz,
    until: dayText(new Date(campaign.useUntil.getTime() - 1)),
    state,
    live: state === "Kupon berilmoqda",
    paused: campaign.status === "paused",
    over: campaign.status === "cancelled" || campaign.useUntil <= now,
    active: counts.active,
    typed,
    missing: Boolean(typed) && !found,
    found: found && {
      id: found._id,
      code: showCode(found.code),
      state: STATES[found.state],
      isActive: found.state === "active",
      isUsed: found.state === "used",
      issued: momentText(found.issuedAt),
      used: found.used && { at: momentText(found.used.at), store: stores.find(({ _id }) => _id.equals(found.used!.storeId))?.name.uz, cashier: who(found.used.cashierId) },
      undone: found.undone?.map((entry) => ({ at: momentText(entry.at), by: entry.by === "admin" ? "admin" : who(entry.cashierId), cashier: who(entry.cashierId) })),
    },
  });
});

const back = (req: Request, res: Response, word: string) => {
  const code = String(req.body?.code ?? "").replace(/[^0-9A-Z]/g, "").slice(0, 8);
  res.redirect(303, `/admin/promotions/${idOf(req)}/coupons?done=${word}${code ? `&code=${code}` : ""}`);
};
const couponOf = (req: Request) => {
  const id = String(req.body?.couponId ?? "");
  if (!ID.test(id)) throw new HttpError(400, "Not a coupon");
  return id;
};

couponsAdmin.post("/pause", async (req, res) => back(req, res, (await setGiving(actor(res), idOf(req), false)) ? "paused" : "nothing"));
couponsAdmin.post("/resume", async (req, res) => back(req, res, (await setGiving(actor(res), idOf(req), true)) ? "resumed" : "nothing"));
couponsAdmin.post("/cancel", async (req, res) => back(req, res, (await cancelCampaign(actor(res), idOf(req))) ? "cancelled" : "nothing"));
couponsAdmin.post("/undo", async (req, res) => back(req, res, (await undoByAdmin(actor(res), idOf(req), couponOf(req))) ? "undone" : "nothing"));
couponsAdmin.post("/cancel-one", async (req, res) => back(req, res, (await cancelOne(actor(res), idOf(req), couponOf(req))) ? "one" : "nothing"));
