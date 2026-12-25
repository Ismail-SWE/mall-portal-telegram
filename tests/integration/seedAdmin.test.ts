import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { verify } from "@node-rs/argon2";
import { firstAdmin } from "../../src/config/env.js";
import { connectDb } from "../../src/db.js";
import { Admin, AuditLog } from "../../src/models/index.js";
import { saveAdmin } from "../../src/services/adminService.js";
import { startTestDb } from "../helpers/db.js";

let stop: () => Promise<void>;
beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
});
afterAll(async () => stop());

const admin = { email: "admin@mall.example", password: "a-long-password", name: "Admin" };
const stored = () => Admin.findOne({ email: admin.email }).select("+passwordHash").orFail();

describe("the first admin", () => {
  it("is saved with an Argon2id hash, never with the password", async () => {
    expect(await saveAdmin(admin)).toBe("created");
    const { passwordHash } = await stored();
    expect(passwordHash).toMatch(/^\$argon2id\$/);
    expect(await verify(passwordHash, admin.password)).toBe(true);
    expect(JSON.stringify(await AuditLog.find().lean())).not.toContain("argon2");
  });

  it("is not changed by a second run", async () => {
    const before = await stored();
    expect(await saveAdmin({ ...admin, password: "another-password" })).toBe("exists");
    expect((await stored()).toObject()).toEqual(before.toObject());
    expect(await Admin.countDocuments()).toBe(1);
  });

  it("gets a new password only when asked, and open logins end", async () => {
    const before = await stored();
    expect(await saveAdmin({ ...admin, password: "another-password" }, true)).toBe("changed");
    const after = await stored();
    expect(await verify(after.passwordHash, "another-password")).toBe(true);
    expect(after.sessionVersion).toBe(before.sessionVersion + 1);
  });
});

describe("ADMIN_SEED_ variables", () => {
  afterEach(() => {
    delete process.env.ADMIN_SEED_EMAIL;
    delete process.env.ADMIN_SEED_PASSWORD;
  });

  it("refuse a short password without printing it", () => {
    process.env.ADMIN_SEED_EMAIL = "Admin@Mall.example ";
    process.env.ADMIN_SEED_PASSWORD = "short-one";
    expect(firstAdmin).toThrow(/ADMIN_SEED_PASSWORD/);
    expect(firstAdmin).not.toThrow(/short-one/);
    process.env.ADMIN_SEED_PASSWORD = admin.password;
    expect(firstAdmin().email).toBe(admin.email);
  });
});
