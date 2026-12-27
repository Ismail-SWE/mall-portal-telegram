import { randomInt, randomUUID } from "node:crypto";
import { verify } from "@node-rs/argon2";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { FormError } from "../lib/formError.js";
import { HttpError } from "../lib/httpError.js";
import { Cashier, Coupon, Store } from "../models/index.js";
import type { CashierInput } from "../validators/adminForms.js";
import { hashPassword } from "./adminService.js";
import { type Actor, withAudit } from "./auditService.js";
import { prepareCoupons } from "./couponService.js";

/* The accounts, for the admin */

// 12 signs of 31, without the ones that look alike: more than 700 million billion possibilities. The system makes the password,
// so nobody chooses "gucci123" for a till.
const SIGNS = "23456789abcdefghjkmnpqrstuvwxyz";
const newPassword = () => Array.from({ length: 12 }, () => SIGNS[randomInt(SIGNS.length)]).join("");
export const showPassword = (password: string) => password.replace(/(.{4})(?=.)/g, "$1-");
// Typed with or without the dashes, and a phone likes to begin with a capital letter.
export const plainPassword = (typed: string) => typed.toLowerCase().replace(/[\s-]/g, "");

const about = (cashier: { _id: Actor["_id"]; name: string }) => ({ entityType: "cashier" as const, entityId: cashier._id, entityName: cashier.name });

// Returns the password: it is shown once and kept only as a hash.
export async function addCashier(actor: Actor, input: CashierInput & { login: string }): Promise<string> {
  await prepareCoupons();
  const password = newPassword();
  const passwordHash = await hashPassword(password);
  await withAudit(actor, async (session) => {
    if (!(await Store.exists({ _id: input.storeId }).session(session))) throw new FormError({ storeId: "Do'konni tanlang" });
    if (await Cashier.exists({ login: input.login }).session(session)) throw new FormError({ login: "Bu login band" });
    const cashier = new Cashier({ ...input, passwordHash });
    await cashier.save({ session });
    return { action: "create", ...about(cashier) };
  }).catch((error: unknown) => {
    if ((error as { code?: unknown })?.code === 11000) throw new FormError({ login: "Bu login band" });
    throw error;
  });
  return password;
}

async function change(actor: Actor, id: string, work: (cashier: InstanceType<typeof Cashier>, session: Parameters<Parameters<typeof withAudit>[1]>[0]) => Promise<string[] | null>) {
  await prepareCoupons();
  await withAudit(actor, async (session) => {
    const cashier = await Cashier.findById(id).session(session);
    if (!cashier) throw new HttpError(404, "No such cashier");
    const fields = await work(cashier, session);
    if (!fields?.length) return null;
    await cashier.save({ session });
    return { action: "update", ...about(cashier), fields };
  });
}

export const saveCashier = (actor: Actor, id: string, input: CashierInput) =>
  change(actor, id, async (cashier, session) => {
    if (!(await Store.exists({ _id: input.storeId }).session(session))) throw new FormError({ storeId: "Do'konni tanlang" });
    cashier.set(input);
    // An open login of the old store must not go on.
    if (cashier.isModified("storeId")) cashier.sessionVersion += 1;
    return cashier.directModifiedPaths().filter((path) => path !== "sessionVersion");
  });

export const setCashierActive = (actor: Actor, id: string, isActive: boolean) =>
  change(actor, id, async (cashier) => {
    if (cashier.isActive === isActive) return null;
    cashier.isActive = isActive;
    cashier.sessionVersion += 1;
    return [isActive ? "cashierResumed" : "cashierStopped"];
  });

export async function resetPassword(actor: Actor, id: string): Promise<string> {
  const password = newPassword();
  const passwordHash = await hashPassword(password);
  await change(actor, id, async (cashier) => {
    cashier.passwordHash = passwordHash;
    cashier.sessionVersion += 1;
    return ["password"];
  });
  return password;
}

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

// With the numbers of the last 30 days. Many undone operations are a reason to ask.
export async function readCashiers(now = new Date()) {
  await prepareCoupons();
  const since = new Date(now.getTime() - MONTH_MS);
  const [cashiers, stores, used, undone] = await Promise.all([
    Cashier.find().sort({ isActive: -1, name: 1, _id: 1 }).lean(),
    Store.find().select("name").lean(),
    Coupon.aggregate<{ _id: Actor["_id"]; count: number }>([{ $match: { "used.at": { $gte: since } } }, { $group: { _id: "$used.cashierId", count: { $sum: 1 } } }]),
    Coupon.aggregate<{ _id: Actor["_id"]; count: number }>([
      { $match: { "undone.at": { $gte: since } } }, { $unwind: "$undone" }, { $match: { "undone.at": { $gte: since }, "undone.by": "cashier" } },
      { $group: { _id: "$undone.cashierId", count: { $sum: 1 } } },
    ]),
  ]);
  const of = (list: { _id: Actor["_id"]; count: number }[], id: Actor["_id"]) => list.find(({ _id }) => id.equals(_id))?.count ?? 0;
  return cashiers.map((cashier) => ({
    ...cashier,
    store: stores.find(({ _id }) => _id.equals(cashier.storeId))?.name.uz ?? "Do'kon topilmadi",
    used: of(used, cashier._id),
    undone: of(undone, cashier._id),
  }));
}

/* The login at the till */

export const SHIFT_HOURS = 12;
// The admin panel signs its cookie with the same secret. This word keeps the two apart: neither is accepted at the other door.
const AUDIENCE = "cashier";
const sessionSchema = z.object({ sub: z.string().regex(/^[0-9a-f]{24}$/), sv: z.number(), jti: z.uuid() });

// Checked when there is no such cashier, so that the time of the answer does not tell which logins exist.
let nobody: Promise<string> | null = null;

export async function loginCashier(login: string, typed: string, secret: string): Promise<string | null> {
  await prepareCoupons();
  const cashier = await Cashier.findOne({ login: { $eq: login }, isActive: true }).select("+passwordHash").lean();
  const right = await verify(cashier?.passwordHash ?? (await (nobody ??= hashPassword(randomUUID()))), plainPassword(typed));
  if (!cashier || !right) return null;
  await Cashier.updateOne({ _id: cashier._id }, { $set: { lastLoginAt: new Date() } }, { timestamps: false });
  return jwt.sign({ sv: cashier.sessionVersion }, secret, { algorithm: "HS256", audience: AUDIENCE, subject: cashier._id.toString(), jwtid: randomUUID(), expiresIn: SHIFT_HOURS * 60 * 60 });
}

// Asked on every request: a stopped cashier or a hidden store counts at once.
export async function findCashier(token: string, secret: string) {
  let content: unknown;
  try {
    content = jwt.verify(token, secret, { algorithms: ["HS256"], audience: AUDIENCE });
  } catch {
    return null;
  }
  const session = sessionSchema.safeParse(content).data;
  if (!session) return null;
  await prepareCoupons();
  const cashier = await Cashier.findOne({ _id: session.sub, isActive: true, sessionVersion: session.sv }).select("name storeId").lean();
  const store = cashier && (await Store.findOne({ _id: cashier.storeId, isActive: true }).select("name").lean());
  return cashier && store ? { cashier: { ...cashier, store: store.name }, id: session.jti } : null;
}

// Ends every open login of this cashier, also on another till.
export async function endShift(id: string): Promise<void> {
  await Cashier.updateOne({ _id: id }, { $inc: { sessionVersion: 1 } });
}
