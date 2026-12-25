import { hash } from "@node-rs/argon2";
import { requireDb } from "../db.js";
import { Admin } from "../models/index.js";
import { withAudit } from "./auditService.js";

// Argon2id with the amounts that OWASP recommends: 19 MB of memory and 2 rounds for every guess.
export const hashPassword = (password: string) => hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 });

type NewAdmin = { email: string; password: string; name: string };

// Adds the admin. One that exists keeps the password, unless resetPassword is asked for; that also ends all open logins.
export async function saveAdmin({ email, password, name }: NewAdmin, resetPassword = false): Promise<"created" | "changed" | "exists"> {
  await requireDb();
  // The unique rule for emails must exist before the first record.
  await Admin.init();
  const existing = await Admin.findOne({ email: { $eq: email } });
  if (existing && !resetPassword) return "exists";

  const passwordHash = await hashPassword(password);
  const admin = existing ?? new Admin({ email, name, passwordHash });
  await withAudit(admin, async (session) => {
    if (existing) await Admin.updateOne({ _id: admin._id }, { $set: { passwordHash }, $inc: { sessionVersion: 1 } }, { session });
    else await Admin.create([{ _id: admin._id, email, name, passwordHash }], { session });
    return { action: existing ? "update" : "create", entityType: "admin", entityId: admin._id, entityName: admin.name };
  });
  return existing ? "changed" : "created";
}
