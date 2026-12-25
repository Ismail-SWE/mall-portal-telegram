import type { Express } from "express";
import request from "supertest";
import { saveAdmin } from "../../src/services/adminService.js";

export const ORIGIN = "https://mall.example";
export const EMAIL = "admin@mall.example";
export const PASSWORD = "a-long-password";

// Secrets and one admin. The database must be connected.
export async function prepareAdmin() {
  process.env.PUBLIC_BASE_URL = ORIGIN;
  process.env.JWT_SECRET = "j".repeat(40);
  process.env.CSRF_SECRET = "c".repeat(40);
  await saveAdmin({ email: EMAIL, password: PASSWORD, name: "Sinov Admin" });
}

export const tryLogin = (app: Express, fields: object = {}, origin: string | null = ORIGIN) => {
  const post = request(app).post("/admin/login").type("form");
  if (origin !== null) post.set("Origin", origin);
  return post.send({ email: EMAIL, password: PASSWORD, ...fields });
};

// What a browser does after the login: it sends the cookie, and the forms carry the token of the page.
export async function loggedIn(app: Express) {
  const answer = await tryLogin(app);
  if (answer.status !== 303) throw new Error(`Login failed: ${answer.status}`);
  const cookie = String(answer.headers["set-cookie"]![0]).split(";")[0]!;
  const get = (path: string) => request(app).get(path).set("Cookie", cookie);
  const csrf = /name="csrf" value="([^"]+)"/.exec((await get("/admin")).text)![1]!;
  const post = (path: string, fields: object = {}) =>
    request(app).post(path).set("Cookie", cookie).set("Origin", ORIGIN).type("form").send({ csrf, ...fields });
  return { cookie, csrf, get, post };
}
