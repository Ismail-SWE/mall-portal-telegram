import { randomUUID } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { requireDb } from "../db.js";
import { Admin } from "../models/index.js";
import { type Actor, withAudit } from "./auditService.js";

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

export const SESSION_HOURS = 8;

const sessionSchema = z.object({
  sub: z.string().regex(/^[0-9a-f]{24}$/),
  // The sessionVersion of the admin at the login. A logout raises it, and every older cookie stops working.
  sv: z.number(),
  // Different for every login; the form tokens are made from it (src/middleware/adminSession.ts).
  jti: z.uuid(),
});

// Checked when there is no such admin, so the answer takes the same time and does not tell which emails exist.
let nobody: Promise<string> | null = null;

// Returns the text for the session cookie, or null when the email or the password is wrong.
// The login is recorded first: if that fails, there is no cookie either.
export async function login(email: string, password: string, secret: string): Promise<string | null> {
  await requireDb();
  const admin = await Admin.findOne({ email: { $eq: email }, isActive: true }).select("+passwordHash").lean();
  const right = await verify(admin?.passwordHash ?? (await (nobody ??= hashPassword(randomUUID()))), password);
  if (!admin || !right) return null;

  await withAudit(admin, async () => ({ action: "login", entityType: "admin", entityId: admin._id, entityName: admin.name }));
  return jwt.sign({ sv: admin.sessionVersion }, secret, {
    algorithm: "HS256",
    subject: admin._id.toString(),
    jwtid: randomUUID(),
    expiresIn: SESSION_HOURS * 60 * 60,
  });
}

// Who sent this cookie? Asked on every request, so a logout or a blocked admin counts at once. Null = nobody we know.
export async function findSession(token: string, secret: string) {
  let content: unknown;
  try {
    // Only our own algorithm: the token must not choose how it is checked.
    content = jwt.verify(token, secret, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
  const session = sessionSchema.safeParse(content).data;
  // A cashier's login is signed with the same secret but made for another door (cashierService.ts).
  if (!session || (content as jwt.JwtPayload).aud !== undefined) return null;
  await requireDb();
  const admin = await Admin.findOne({ _id: session.sub, isActive: true, sessionVersion: session.sv }).select("name").lean();
  return admin && { admin, id: session.jti };
}

// Ends every open login of this admin, also on other devices.
export async function logout(actor: Actor): Promise<void> {
  await withAudit(actor, async (session) => {
    await Admin.updateOne({ _id: actor._id }, { $inc: { sessionVersion: 1 } }, { session });
    return { action: "logout", entityType: "admin", entityId: actor._id, entityName: actor.name };
  });
}
