import type { RequestHandler } from "express";
import { z } from "zod";
import { adminSecrets, MAX_PASSWORD } from "../../config/env.js";
import { actor, clearSessionCookie, setSessionCookie } from "../../middleware/adminSession.js";
import { countLogin, forgetFailedLogins } from "../../middleware/rateLimit.js";
import { login, logout } from "../../services/adminService.js";

const loginForm = z.object({
  email: z.string().trim().toLowerCase().min(1).max(254),
  password: z.string().min(1).max(MAX_PASSWORD),
});

export const showLogin: RequestHandler = (_req, res) => {
  if (res.locals.admin) return res.redirect(302, "/admin");
  res.render("admin/login", { layout: "admin", title: "Kirish" });
};

export const sendLogin: RequestHandler = async (req, res) => {
  const form = loginForm.safeParse(req.body).data;
  if (form) {
    await countLogin(req, res, form.email);
    const token = await login(form.email, form.password, adminSecrets()!.jwt);
    if (token) {
      await forgetFailedLogins(form.email);
      setSessionCookie(req, res, token);
      return res.redirect(303, "/admin");
    }
  }
  // One text for every reason: it must not tell whether the email exists.
  res.status(401).render("admin/login", { layout: "admin", title: "Kirish", failed: true, email: form?.email });
};

export const sendLogout: RequestHandler = async (req, res) => {
  await logout(actor(res));
  clearSessionCookie(req, res);
  res.redirect(303, "/admin/login");
};
