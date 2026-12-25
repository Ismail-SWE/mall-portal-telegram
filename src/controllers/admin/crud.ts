import { type Request, type Response, Router } from "express";
import { FormError } from "../../lib/formError.js";
import { HttpError } from "../../lib/httpError.js";
import { actor } from "../../middleware/adminSession.js";
import type { Actor } from "../../services/auditService.js";
import { fieldLabel } from "./labels.js";

// What stands in the fields of a form: from the record, or as the admin typed it when something was wrong.
export type Values = Record<string, unknown>;

type Section<R> = {
  // The address and the menu item: /admin/stores. The pages are views/admin/stores.hbs and stores-form.hbs.
  path: string;
  title: string;
  newTitle: string;
  // What the messages call one record: "Do'kon saqlandi".
  one: string;
  // The rows and the filters for the page of the list; "back" is the address of the filters. "query" is not checked yet.
  list: (query: unknown) => Promise<{ rows: object[]; back?: string }>;
  find: (id: string) => Promise<R | undefined>;
  name: (record: R) => string;
  isActive: (record: R) => boolean;
  // Without a record: an empty form, or one that begins with something from the address.
  values: (record: R | undefined, query?: unknown) => Values;
  // The lists to choose from in the form.
  choices?: (values: Values, record: R | undefined) => Promise<object>;
  // Null as the id: a new record. "body" is not checked yet.
  save: (actor: Actor, id: string | null, body: unknown, record: R | undefined) => Promise<void>;
  setActive: (actor: Actor, id: string, isActive: boolean) => Promise<void>;
  remove: (actor: Actor, id: string) => Promise<void>;
};

const NOTICES: Record<string, string> = {
  saved: "saqlandi. Saytda eski ma'lumot ko'rinib tursa, yana bir marta «Saqlash»ni bosing.",
  deleted: "o'chirildi.",
  shown: "endi saytda ko'rinadi.",
  hidden: "yashirildi, endi saytda ko'rinmaydi.",
};
// The address holds only a short word; its text comes from the list above.
export const notice = (req: Request, one: string) =>
  Object.hasOwn(NOTICES, String(req.query.done)) ? `${one} ${NOTICES[String(req.query.done)]}` : undefined;

// The filters of the list the admin came from ("q=nike&floor=..."), so that they are still there after a change.
// Only what an address needs: anything else could lead to another page.
function backTo(req: Request): string {
  const back: unknown = req.body?.back ?? req.query.back;
  return typeof back === "string" && /^[\w%=&+.~*-]{1,900}$/.test(back) ? back : "";
}

// Does the change. When the form is wrong, "again" shows it with the errors, and nothing was saved.
export async function submit(res: Response, target: string, work: () => Promise<void>, again: (errors: Record<string, string>) => Promise<void>) {
  try {
    await work();
  } catch (error) {
    if (!(error instanceof FormError)) throw error;
    res.status(422);
    return again(error.fields);
  }
  // After a redirect, refreshing the page does not send the form again.
  res.redirect(303, target);
}

// The message above a form that was not saved: what is wrong as a whole, and a link to every field that needs a correction.
export const problems = (errors: Record<string, string>, prefix = "") => {
  const { form, ...fields } = errors;
  const links = Object.keys(fields).map((field) => ({ field: `${prefix}${field}`, label: fieldLabel(field) }));
  return form || links.length ? { form, links } : undefined;
};

// The same pages and actions for stores, categories and promotions.
export function crud<R>(section: Section<R>): Router {
  const router = Router();
  const home = `/admin/${section.path}`;
  const here = { layout: "admin", section: { [section.path]: true }, home };

  router.param("id", (_req, _res, next, id: string) => next(/^[0-9a-f]{24}$/.test(id) ? undefined : new HttpError(404, "Not an id")));

  const load = async (id: string) => {
    const record = await section.find(id);
    if (!record) throw new HttpError(404, "Record not found");
    return record;
  };

  const done = (req: Request, word: string) => `${home}?${[backTo(req), `done=${word}`].filter(Boolean).join("&")}`;

  async function showForm(req: Request, res: Response, record: R | undefined, values: Values, errors: Record<string, string> = {}) {
    const id = record && req.params.id;
    const back = backTo(req);
    res.render(`admin/${section.path}-form`, {
      ...here,
      title: record ? section.name(record) : section.newTitle,
      listTitle: section.title,
      listUrl: back ? `${home}?${back}` : home,
      back,
      action: id ? `${home}/${id}` : home,
      id,
      existing: Boolean(record),
      isActive: record && section.isActive(record),
      values,
      errors,
      problems: problems(errors),
      ...(await section.choices?.(values, record)),
    });
  }

  router.get("/", async (req, res) => {
    const list = await section.list(req.query);
    // Added to the links of the rows, so that the form can lead back to the same filters.
    const keep = list.back && `?back=${encodeURIComponent(list.back)}`;
    res.render(`admin/${section.path}`, { ...here, title: section.title, notice: notice(req, section.one), keep, ...list });
  });
  router.get("/new", (req, res) => showForm(req, res, undefined, section.values(undefined, req.query)));
  router.post("/", (req, res) =>
    submit(res, done(req, "saved"), () => section.save(actor(res), null, req.body, undefined), (errors) => showForm(req, res, undefined, req.body, errors)),
  );

  router.get("/:id", async (req, res) => {
    const record = await load(req.params.id);
    await showForm(req, res, record, section.values(record));
  });
  router.post("/:id", async (req, res) => {
    const record = await load(req.params.id);
    await submit(res, done(req, "saved"), () => section.save(actor(res), req.params.id, req.body, record), (errors) => showForm(req, res, record, req.body, errors));
  });

  // Not "switch" but "on" or "off", so pressing the button twice does no harm.
  const press = (path: string, word: string, work: (actor: Actor, id: string) => Promise<void>) =>
    router.post(path, async (req: Request<{ id: string }>, res) => {
      const record = await load(req.params.id);
      await submit(res, done(req, word), () => work(actor(res), req.params.id), (errors) => showForm(req, res, record, section.values(record), errors));
    });
  press("/:id/show", "shown", (who, id) => section.setActive(who, id, true));
  press("/:id/hide", "hidden", (who, id) => section.setActive(who, id, false));
  press("/:id/delete", "deleted", section.remove);

  return router;
}
