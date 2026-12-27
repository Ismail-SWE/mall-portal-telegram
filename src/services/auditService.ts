import mongoose, { type ClientSession, type Types } from "mongoose";
import { requireDb } from "../db.js";
import { AuditLog } from "../models/index.js";
import { forgetPages } from "./pageCache.js";

export type Actor = { _id: Types.ObjectId; name: string };
export type EntityType = "admin" | "store" | "category" | "promotion" | "floor" | "settings" | "coupons" | "cashier";
export type Action = "create" | "update" | "delete" | "deactivate" | "activate" | "login" | "logout";
export type Entry = { action: Action; entityType: EntityType; entityId?: Types.ObjectId; entityName?: string; fields?: string[] };

const PAGE = 30;

// The only way to change content in the admin panel. The change and its record are one transaction: both are saved or neither.
// "work" makes the change with the given session and says what it did; null = nothing was different, so nothing is recorded.
// MongoDB may run it again after a conflict, so it must read everything it needs inside.
export async function withAudit(actor: Actor, work: (session: ClientSession) => Promise<Entry | null>): Promise<Entry | null> {
  await requireDb();
  let entry: Entry | null = null;
  await mongoose.connection.transaction(async (session) => {
    entry = await work(session);
    if (entry) await AuditLog.create([{ adminId: actor._id, adminName: actor.name, ...entry }], { session });
  });
  const saved = entry as Entry | null;
  // Also when nothing was different: saving again is how the admin repairs a site that still shows the old text.
  if (saved?.entityType !== "admin" && saved?.entityType !== "cashier") await forgetPages();
  return saved;
}

// The newest first. One more than a page is read, to know whether there is a next page.
export async function listAudit({ page = 1, size = PAGE, entityType, action }: { page?: number; size?: number; entityType?: EntityType; action?: Action } = {}) {
  await requireDb();
  const entries = await AuditLog.find({ ...(entityType && { entityType }), ...(action && { action }) })
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * size)
    .limit(size + 1)
    .lean();
  return { entries: entries.slice(0, size), more: entries.length > size };
}
