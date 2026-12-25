import { type Request, type Response, Router } from "express";
import { FormError } from "../../lib/formError.js";
import { HttpError } from "../../lib/httpError.js";
import { actor } from "../../middleware/adminSession.js";
import type { Actor } from "../../services/auditService.js";

// What stands in the fields of a form: from the record, or as the admin typed it when something was wrong.
export type Values = Record<string, unknown>;

type Section<R> = {
  // The address and the menu item: /admin/stores. The pages are views/admin/stores.hbs and stores-form.hbs.
  path: string;
  title: string;
  newTitle: string;
  list: () => Promise<object[]>;
  find: (id: string) => Promise<R | undefined>;
  name: (record: R) => string;
  isActive: (record: R) => boolean;
  values: (record: R | undefined) => Values;
  // The lists to choose from in the form.
  choices?: (values: Values, record: R | undefined) => Promise<object>;
  // Null as the id: a new record. "body" is not checked yet.
  save: (actor: Actor, id: string | null, body: unknown, record: R | undefined) => Promise<void>;
  setActive: (actor: Actor, id: string, isActive: boolean) => Promise<void>;
  remove: (actor: Actor, id: string) => Promise<void>;
};

const NOTICES: Record<string, string> = {
  saved: "Saqlandi. Saytda eski ma'lumot ko'rinib tursa, yana bir marta «Saqlash»ni bosing.",
  deleted: "O'chirildi.",
  shown: "Yoqildi. Endi saytda ko'rinadi.",
  hidden: "Yashirildi. Endi saytda ko'rinmaydi.",
};
// The address holds only a short word; its text comes from the list above.
export const notice = (req: Request) => (Object.hasOwn(NOTICES, String(req.query.done)) ? NOTICES[String(req.query.done)] : undefined);

// Does the change. When the form is wrong, "again" shows it with the errors, and nothing was saved.
export async function submit(res: Response, target: string, work: () => Promise<void>, again: (errors: Record<string, string>) => Promise<void>) {
  try {
    await work();
  } catch (error) {
    if (!(error instanceof FormError)) throw error;
    res.status(422);
    return again({ form: "Saqlanmadi. Belgilangan joylarni tuzating", ...error.fields });
  }
  // After a redirect, refreshing the page does not send the form again.
  res.redirect(303, target);
}

// The same six pages and actions for stores, categories and promotions.
export function crud<R>(section: Section<R>): Router {
  const router = Router();
  const home = `/admin/${section.path}`;
  const here = { section: { [section.path]: true } };

  router.param("id", (_req, _res, next, id: string) => next(/^[0-9a-f]{24}$/.test(id) ? undefined : new HttpError(404, "Not an id")));

  const load = async (id: string) => {
    const record = await section.find(id);
    if (!record) throw new HttpError(404, "Record not found");
    return record;
  };

  async function showForm(res: Response, id: string | null, record: R | undefined, values: Values, errors: Record<string, string> = {}) {
    res.render(`admin/${section.path}-form`, {
      layout: "admin",
      ...here,
      title: record ? section.name(record) : section.newTitle,
      home,
      action: id ? `${home}/${id}` : home,
      existing: Boolean(record),
      isActive: record && section.isActive(record),
      values,
      errors,
      ...(await section.choices?.(values, record)),
    });
  }

  router.get("/", async (req, res) => {
    res.render(`admin/${section.path}`, { layout: "admin", ...here, title: section.title, home, notice: notice(req), rows: await section.list() });
  });
  router.get("/new", (_req, res) => showForm(res, null, undefined, section.values(undefined)));
  router.post("/", (req, res) =>
    submit(res, `${home}?done=saved`, () => section.save(actor(res), null, req.body, undefined), (errors) => showForm(res, null, undefined, req.body, errors)),
  );

  router.get("/:id", async (req, res) => {
    const record = await load(req.params.id);
    await showForm(res, req.params.id, record, section.values(record));
  });
  router.post("/:id", async (req, res) => {
    const { id } = req.params;
    const record = await load(id);
    await submit(res, `${home}?done=saved`, () => section.save(actor(res), id, req.body, record), (errors) => showForm(res, id, record, req.body, errors));
  });

  // Not "switch" but "on" or "off", so pressing the button twice does no harm.
  const press = (path: string, done: string, work: (actor: Actor, id: string) => Promise<void>) =>
    router.post(path, async (req: Request<{ id: string }>, res) => {
      const { id } = req.params;
      const record = await load(id);
      await submit(res, `${home}?done=${done}`, () => work(actor(res), id), (errors) => showForm(res, id, record, section.values(record), errors));
    });
  press("/:id/show", "shown", (who, id) => section.setActive(who, id, true));
  press("/:id/hide", "hidden", (who, id) => section.setActive(who, id, false));
  press("/:id/delete", "deleted", section.remove);

  return router;
}
