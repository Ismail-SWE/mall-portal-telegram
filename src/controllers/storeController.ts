import type { RequestHandler } from "express";
import type { Lang } from "../i18n/index.js";
import { HttpError } from "../lib/httpError.js";
import { findActiveStore } from "../services/storeService.js";

// Reads the address, asks the service for data, passes plain texts of one language to the template.
export const showStore: RequestHandler<{ slug: string }> = async (req, res) => {
  const store = await findActiveStore(req.params.slug);
  if (!store) throw new HttpError(404, "Store not found");

  const lang = res.locals.lang as Lang;
  res.render("store", {
    title: `${store.name[lang]} | Mohir Mall`,
    name: store.name[lang],
    description: store.description[lang],
    category: store.categoryId.name[lang],
    floor: store.floorId.name[lang],
    phone: store.phone,
    imageUrl: store.imageUrl,
  });
};
