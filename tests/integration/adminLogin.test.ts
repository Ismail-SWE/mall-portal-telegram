import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import { Admin, AuditLog } from "../../src/models/index.js";
import { startTestDb } from "../helpers/db.js";
import { EMAIL, loggedIn, ORIGIN, PASSWORD, prepareAdmin, tryLogin } from "../helpers/admin.js";

let stop: () => Promise<void>;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
  await prepareAdmin();
});
afterAll(async () => stop());
beforeEach(async () => {
  await mongoose.connection.collection("rateLimits").deleteMany({});
  app = createApp();
});

describe("without a login", () => {
  it("every page leads to the login form and every change is refused", async () => {
    for (const path of ["/admin", "/admin/stores", "/admin/settings", "/admin/audit", "/ADMIN/floors", "/admin/nothing"]) {
      const answer = await request(app).get(path);
      expect([path, answer.status, answer.headers.location]).toEqual([path, 302, "/admin/login"]);
    }
    for (const path of ["/admin/stores", "/admin/settings", "/admin/logout"]) {
      expect((await request(app).post(path).set("Origin", ORIGIN).type("form").send({})).status).toBe(401);
    }
  });

  it("the login page is never kept and allows only our own files", async () => {
    const page = await request(app).get("/admin/login").expect(200);
    expect(page.headers["cache-control"]).toBe("no-store");
    expect(page.headers["vercel-cdn-cache-control"]).toBeUndefined();
    expect(page.headers["content-security-policy"]).toContain("script-src 'self'");
    expect(page.headers["content-security-policy"]).not.toContain("unsafe");
    expect(page.headers["referrer-policy"]).toBe("same-origin");
    expect(page.headers["x-robots-tag"]).toBe("noindex");
  });

  it("the panel is closed when a secret is missing, and the site works", async () => {
    const secret = process.env.CSRF_SECRET;
    process.env.CSRF_SECRET = "";
    try {
      expect((await request(app).get("/admin/login")).status).toBe(503);
      expect((await request(app).get("/uz/about")).status).toBe(200);
    } finally {
      process.env.CSRF_SECRET = secret;
    }
  });
});

describe("login", () => {
  it("records the login and gives a cookie that scripts and other sites cannot use", async () => {
    await AuditLog.deleteMany({});
    const answer = await tryLogin(app, { email: " Admin@Mall.example " }).expect(303);
    const cookie = String(answer.headers["set-cookie"]);
    for (const part of ["HttpOnly", "SameSite=Strict", "Path=/admin", "Max-Age=28800"]) expect(cookie).toContain(part);
    expect(await AuditLog.find().lean()).toMatchObject([{ action: "login", adminName: "Sinov Admin" }]);
    // Any address that is not our own computer: only over HTTPS.
    const live = await request(app).post("/admin/login").set("Host", "mall.example").set("Origin", ORIGIN).type("form").send({ email: EMAIL, password: PASSWORD });
    expect(String(live.headers["set-cookie"])).toContain("Secure");
  });

  it("gives no cookie when the login cannot be recorded", async () => {
    const broken = vi.spyOn(AuditLog, "create").mockRejectedValue(new Error("no journal"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const answer = await tryLogin(app);
    broken.mockRestore();
    log.mockRestore();
    expect(answer.status).toBe(500);
    expect(answer.headers["set-cookie"]).toBeUndefined();
  });

  it("is refused from another site, also without an Origin", async () => {
    for (const origin of [null, "null", "https://evil.example", "https://mall.example.evil.example", "http://mall.example"]) {
      const answer = await tryLogin(app, {}, origin);
      expect([origin, answer.status]).toEqual([origin, 403]);
      expect(answer.headers["set-cookie"]).toBeUndefined();
    }
  });

  it("answers the same for a wrong password, an unknown email and a strange form", async () => {
    const answers = [
      await tryLogin(app, { password: "wrong-password" }),
      await tryLogin(app, { email: "other@mall.example" }),
      await tryLogin(app, { password: ["a", "b"] }),
      await tryLogin(app, { "email[$ne]": "x", email: "" }),
    ];
    for (const answer of answers) {
      expect(answer.status).toBe(401);
      expect(answer.text).toContain("Email yoki parol noto'g'ri.");
    }
  });

  it("refuses the sixth try for one email, even with the right password", async () => {
    for (let n = 0; n < 5; n++) expect((await tryLogin(app, { password: "wrong-password" })).status).toBe(401);
    const sixth = await tryLogin(app);
    expect(sixth.status).toBe(429);
    expect(Number(sixth.headers["retry-after"])).toBeGreaterThan(800);
  });

  it("counts tries that arrive at the same moment", async () => {
    const answers = await Promise.all(Array.from({ length: 12 }, () => tryLogin(app, { password: "wrong-password" })));
    expect(answers.filter((answer) => answer.status === 401).length).toBeLessThanOrEqual(5);
  });

  it("the right password forgets the failed tries", async () => {
    for (let round = 0; round < 2; round++) {
      for (let n = 0; n < 4; n++) await tryLogin(app, { password: "wrong-password" });
      expect((await tryLogin(app)).status).toBe(303);
    }
  });

  it("allows 20 tries from one address, whatever the emails are", async () => {
    for (let n = 0; n < 20; n++) expect((await tryLogin(app, { email: `a${n}@mall.example` })).status).toBe(401);
    expect((await tryLogin(app)).status).toBe(429);
  });
});

describe("session", () => {
  it("the old cookie does not work after a logout", async () => {
    const admin = await loggedIn(app);
    expect((await admin.get("/admin")).status).toBe(200);
    const answer = await admin.post("/admin/logout").expect(303);
    expect(String(answer.headers["set-cookie"])).toMatch(/mm_admin=;.*Path=\/admin/);
    expect((await admin.get("/admin")).headers.location).toBe("/admin/login");
    expect((await admin.post("/admin/settings")).status).toBe(401);
    expect(await AuditLog.findOne().sort({ _id: -1 }).lean()).toMatchObject({ action: "logout" });
  });

  it("a blocked admin loses the access at once", async () => {
    const admin = await loggedIn(app);
    await Admin.updateOne({}, { isActive: false });
    try {
      expect((await admin.get("/admin")).status).toBe(302);
      expect((await tryLogin(app)).status).toBe(401);
    } finally {
      await Admin.updateOne({}, { isActive: true });
    }
  });

  it("forged and expired cookies do not work", async () => {
    const { _id, sessionVersion: sv } = await Admin.findOne().orFail();
    const claims = { sub: String(_id), sv, jti: crypto.randomUUID() };
    const secret = process.env.JWT_SECRET!;
    const unsigned = [{ alg: "none", typ: "JWT" }, claims].map((part) => Buffer.from(JSON.stringify(part)).toString("base64url")).join(".");
    const open = async (token: string) => (await request(app).get("/admin").set("Cookie", `mm_admin=${token}`)).status;
    expect(await open(jwt.sign(claims, secret, { expiresIn: 60 }))).toBe(200);
    expect(await open(jwt.sign(claims, "x".repeat(40), { expiresIn: 60 }))).toBe(302);
    expect(await open(jwt.sign(claims, secret, { expiresIn: -1 }))).toBe(302);
    expect(await open(jwt.sign(claims, secret, { algorithm: "HS512", expiresIn: 60 }))).toBe(302);
    expect(await open(jwt.sign({ ...claims, sub: "abc" }, secret))).toBe(302);
    expect(await open(`${unsigned}.`)).toBe(302);
    expect(await open("garbage")).toBe(302);
  });

  it("a form without the right token changes nothing", async () => {
    const admin = await loggedIn(app);
    const other = await loggedIn(app);
    expect(other.csrf).not.toBe(admin.csrf);
    for (const csrf of [undefined, "", "wrong", other.csrf, ["a", admin.csrf]]) {
      expect((await admin.post("/admin/logout", { csrf })).status).toBe(403);
    }
    const foreign = request(app).post("/admin/logout").set("Cookie", admin.cookie).set("Origin", "https://evil.example").type("form");
    expect((await foreign.send({ csrf: admin.csrf })).status).toBe(403);
    expect((await admin.get("/admin")).status).toBe(200);
  });
});
