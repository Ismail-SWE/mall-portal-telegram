import { type Request, type Response, Router } from "express";
import { publicBaseUrl } from "../../config/env.js";
import { FormError } from "../../lib/formError.js";
import { HttpError } from "../../lib/httpError.js";
import { actor } from "../../middleware/adminSession.js";
import { addCashier, readCashiers, resetPassword, saveCashier, setCashierActive, showPassword } from "../../services/cashierService.js";
import { readStores } from "../../services/contentService.js";
import { cashierForm, newCashierForm, readForm } from "../../validators/adminForms.js";
import { momentText } from "./couponText.js";
import { problems, submit, type Values } from "./crud.js";

export const cashiersAdmin = Router();

const HOME = "/admin/cashiers";
const here = { layout: "admin", section: { cashiers: true }, home: HOME };
const NOTICES: Record<string, string> = { saved: "Kassir saqlandi.", stopped: "Kassir to'xtatildi, ochiq kirishi yopildi.", resumed: "Kassir yana kira oladi." };

cashiersAdmin.param("id", (_req, _res, next, id: string) => next(/^[0-9a-f]{24}$/.test(id) ? undefined : new HttpError(404, "Not an id")));

type Secret = { name: string; login: string; password: string };

// "secret": the new password. Only in this one answer; it is kept nowhere.
async function showList(req: Request, res: Response, secret?: Secret) {
  const cashiers = await readCashiers();
  res.render("admin/cashiers", {
    ...here,
    title: "Kassirlar",
    notice: Object.hasOwn(NOTICES, String(req.query.done)) ? NOTICES[String(req.query.done)] : undefined,
    secret: secret && { ...secret, password: showPassword(secret.password), address: `${publicBaseUrl() ?? ""}/cashier`.replace(/^https:\/\//, "") },
    rows: cashiers.map((cashier) => ({
      id: cashier._id, name: cashier.name, login: cashier.login, store: cashier.store, used: cashier.used, undone: cashier.undone,
      seen: cashier.lastLoginAt ? momentText(cashier.lastLoginAt) : "Hali kirmagan", isActive: cashier.isActive,
    })),
  });
}

async function showForm(res: Response, values: Values, id?: string, errors: Record<string, string> = {}, isActive = true) {
  res.render("admin/cashiers-form", {
    ...here,
    title: id ? "Kassirni tahrirlash" : "Yangi kassir",
    listTitle: "Kassirlar", listUrl: HOME, id, action: id ? `${HOME}/${id}` : HOME, values, errors, problems: problems(errors), isActive,
    stores: (await readStores()).map((store) => ({ value: store._id, name: store.isActive ? store.name.uz : `${store.name.uz} (yashirilgan)`, selected: String(store._id) === values.storeId })),
  });
}

const find = async (id: string) => {
  const cashier = (await readCashiers()).find(({ _id }) => String(_id) === id);
  if (!cashier) throw new HttpError(404, "No such cashier");
  return cashier;
};

cashiersAdmin.get("/", (req, res) => showList(req, res));
cashiersAdmin.get("/new", (_req, res) => showForm(res, {}));
cashiersAdmin.post("/", async (req, res) => {
  let secret: Secret;
  try {
    const input = readForm(newCashierForm, req.body);
    secret = { name: input.name, login: input.login, password: await addCashier(actor(res), input) };
  } catch (error) {
    if (!(error instanceof FormError)) throw error;
    res.status(422);
    return showForm(res, req.body, undefined, error.fields);
  }
  // No redirect: an address could not carry the password.
  await showList(req, res, secret);
});
cashiersAdmin.get("/:id", async (req, res) => {
  const cashier = await find(req.params.id);
  await showForm(res, { name: cashier.name, login: cashier.login, storeId: String(cashier.storeId) }, req.params.id, {}, cashier.isActive);
});
cashiersAdmin.post("/:id", async (req, res) => {
  const { login, isActive } = await find(req.params.id);
  await submit(res, `${HOME}?done=saved`, () => saveCashier(actor(res), req.params.id, readForm(cashierForm, req.body)), (errors) => showForm(res, { ...req.body, login }, req.params.id, errors, isActive));
});
cashiersAdmin.post("/:id/password", async (req, res) => {
  const { name, login } = await find(req.params.id);
  await showList(req, res, { name, login, password: await resetPassword(actor(res), req.params.id) });
});
for (const [path, on, word] of [["stop", false, "stopped"], ["resume", true, "resumed"]] as const) {
  cashiersAdmin.post(`/:id/${path}`, async (req: Request<{ id: string }>, res) => {
    await setCashierActive(actor(res), req.params.id, on);
    res.redirect(303, `${HOME}?done=${word}`);
  });
}
