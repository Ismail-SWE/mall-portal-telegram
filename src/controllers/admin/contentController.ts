import type { RequestHandler } from "express";
import { HttpError } from "../../lib/httpError.js";
import { PICTURES } from "../../lib/pictures.js";
import { addDays, tashkentDay } from "../../lib/tashkentTime.js";
import { fresh } from "../../lib/version.js";
import { actor } from "../../middleware/adminSession.js";
import * as content from "../../services/contentService.js";
import { findMall } from "../../services/mallService.js";
import { categoryForm, floorForm, promotionForm, readForm, settingsForm, storeForm } from "../../validators/adminForms.js";
import { promotionDates } from "../present.js";
import { crud, notice, submit, type Values } from "./crud.js";

type Item<T extends (...args: any) => Promise<any[]>> = Awaited<ReturnType<T>>[number];
type Store = Item<typeof content.readStores>;
type Category = Item<typeof content.readCategories>;
type Promotion = Item<typeof content.readPromotions>;

const byId = async <T extends { _id: unknown }>(list: Promise<T[]>, id: string) => (await list).find((item) => String(item._id) === id);

// The ready pictures, and the present one of the record if it is not among them.
function pictures(chosen: unknown, current?: string | null) {
  const list = current && !PICTURES.includes(current) ? [current, ...PICTURES] : PICTURES;
  return list.map((value) => ({
    value,
    url: fresh(value),
    name: value.split("/").at(-1)!.replace(/^promo-|\.\w+$/g, ""),
    selected: value === chosen,
  }));
}

export const storesAdmin = crud<Store>({
  path: "stores",
  title: "Do'konlar",
  newTitle: "Yangi do'kon",
  list: async () => {
    const [stores, categories, floors] = await Promise.all([content.readStores(), content.readCategories(), content.readFloors()]);
    const labels = new Map(floors.flatMap((floor) => floor.zones.map((zone) => [zone.zoneId, `${floor.name.uz}, ${zone.label}`])));
    return stores.map((store) => ({
      id: store._id,
      name: store.name.uz,
      picture: store.imageUrl && fresh(store.imageUrl),
      details: [categories.find((category) => category._id.equals(store.categoryId))?.name.uz, labels.get(store.zoneId)].filter(Boolean).join(" · "),
      hidden: !store.isActive,
    }));
  },
  find: (id) => byId(content.readStores(), id),
  name: (store) => store.name.uz,
  isActive: (store) => store.isActive,
  values: (store) => ({
    name_uz: store?.name.uz,
    name_ru: store?.name.ru,
    description_uz: store?.description.uz,
    description_ru: store?.description.ru,
    hours_uz: store?.workingHours?.uz,
    hours_ru: store?.workingHours?.ru,
    categoryId: store && String(store.categoryId),
    zoneId: store?.zoneId,
    keywords: store?.keywords.join(", "),
    phone: store?.phone,
    telegramUrl: store?.telegramUrl,
    imageUrl: store?.imageUrl,
  }),
  choices: async (values, record) => {
    const [stores, categories, floors] = await Promise.all([content.readStores(), content.readCategories(), content.readFloors()]);
    const taken = new Set(stores.filter((store) => store.isActive && !(record && store._id.equals(record._id))).map((store) => store.zoneId));
    return {
      categories: categories
        .filter((category) => category.isActive)
        .map((category) => ({ value: category._id, name: category.name.uz, selected: String(category._id) === values.categoryId })),
      floors: floors.map((floor) => ({
        name: floor.name.uz,
        places: floor.zones
          .filter((zone) => !taken.has(zone.zoneId))
          .map((zone) => ({ value: zone.zoneId, name: zone.label, selected: zone.zoneId === values.zoneId })),
      })),
      // A hidden store whose place was given to another one.
      lostPlace: Boolean(record && taken.has(record.zoneId)),
      pictures: pictures(values.imageUrl, record?.imageUrl),
    };
  },
  save: async (who, id, body, record) => content.saveStore(who, id, readForm(storeForm(record?.imageUrl), body)),
  setActive: content.setStoreActive,
  remove: content.deleteStore,
});

export const categoriesAdmin = crud<Category>({
  path: "categories",
  title: "Kategoriyalar",
  newTitle: "Yangi kategoriya",
  list: async () => {
    const [categories, stores] = await Promise.all([content.readCategories(), content.readStores()]);
    return categories.map((category) => ({
      id: category._id,
      name: category.name.uz,
      details: `${stores.filter((store) => store.isActive && category._id.equals(store.categoryId)).length} ta faol do'kon`,
      hidden: !category.isActive,
    }));
  },
  find: (id) => byId(content.readCategories(), id),
  name: (category) => category.name.uz,
  isActive: (category) => category.isActive,
  values: (category) => ({ name_uz: category?.name.uz, name_ru: category?.name.ru, order: category?.order }),
  save: async (who, id, body) => content.saveCategory(who, id, readForm(categoryForm, body)),
  setActive: content.setCategoryActive,
  remove: content.deleteCategory,
});

// endsAt is the first moment after the promotion.
const lastDay = (promotion: Promotion) => tashkentDay(new Date(promotion.endsAt.getTime() - 1));

function promotionState(promotion: Promotion, now = new Date()): string {
  if (promotion.endsAt <= now) return "tugagan";
  return promotion.startsAt > now ? "hali boshlanmagan" : "hozir ko'rinadi";
}

export const promotionsAdmin = crud<Promotion>({
  path: "promotions",
  title: "Aksiyalar",
  newTitle: "Yangi aksiya",
  list: async () => {
    const [promotions, stores] = await Promise.all([content.readPromotions(), content.readStores()]);
    return promotions.map((promotion) => {
      const store = stores.find((item) => promotion.storeId?.equals(item._id));
      return {
        id: promotion._id,
        name: promotion.title.uz,
        picture: promotion.imageUrl && fresh(promotion.imageUrl),
        details: [
          promotion.type === "store" ? (store?.name.uz ?? "Do'kon topilmadi") : "Savdo markazi",
          promotionDates(promotion.startsAt, promotion.endsAt, "uz"),
          promotion.isActive && store && !store.isActive ? "do'koni yashirilgan" : promotion.isActive && promotionState(promotion),
        ]
          .filter(Boolean)
          .join(" · "),
        hidden: !promotion.isActive,
      };
    });
  },
  find: (id) => byId(content.readPromotions(), id),
  name: (promotion) => promotion.title.uz,
  isActive: (promotion) => promotion.isActive,
  values: (promotion) => ({
    title_uz: promotion?.title.uz,
    title_ru: promotion?.title.ru,
    terms_uz: promotion?.terms.uz,
    terms_ru: promotion?.terms.ru,
    storeId: promotion?.storeId && String(promotion.storeId),
    imageUrl: promotion?.imageUrl,
    discountPercent: promotion?.discountPercent,
    firstDay: tashkentDay(promotion?.startsAt ?? new Date()),
    lastDay: promotion ? lastDay(promotion) : addDays(tashkentDay(new Date()), 13),
  }),
  choices: async (values, record) => ({
    stores: (await content.readStores()).map((store) => ({
      value: store._id,
      name: store.isActive ? store.name.uz : `${store.name.uz} (yashirilgan)`,
      selected: String(store._id) === values.storeId,
    })),
    pictures: pictures(values.imageUrl, record?.imageUrl),
  }),
  save: async (who, id, body, record) => content.savePromotion(who, id, readForm(promotionForm(record?.imageUrl), body)),
  setActive: content.setPromotionActive,
  remove: content.deletePromotion,
});

/* Floors: both on one page, each with its own form */

const floorValues = (floor: Item<typeof content.readFloors>): Values => ({
  name_uz: floor.name.uz,
  name_ru: floor.name.ru,
  ...Object.fromEntries(floor.zones.map((zone) => [`label_${zone.zoneId}`, zone.label])),
});

async function floorsPage(failed?: { id: string; values: Values; errors: Record<string, string> }) {
  const [floors, stores] = await Promise.all([content.readFloors(), content.readStores()]);
  return {
    layout: "admin",
    title: "Qavatlar",
    section: { floors: true },
    floors: floors.map((floor) => {
      const mine = failed?.id === String(floor._id) ? failed : undefined;
      const values = mine?.values ?? floorValues(floor);
      return {
        id: floor._id,
        title: floor.name.uz,
        values,
        errors: mine?.errors ?? {},
        places: floor.zones.map((zone) => ({
          field: `label_${zone.zoneId}`,
          label: values[`label_${zone.zoneId}`],
          error: mine?.errors[`label_${zone.zoneId}`],
          store: stores.find((store) => store.isActive && store.zoneId === zone.zoneId)?.name.uz ?? "Bo'sh joy",
        })),
      };
    }),
  };
}

export const showFloors: RequestHandler = async (req, res) => {
  res.render("admin/floors", { ...(await floorsPage()), notice: notice(req) });
};

export const sendFloor: RequestHandler<{ id: string }> = async (req, res) => {
  const { id } = req.params;
  const floor = await byId(content.readFloors(), id);
  if (!floor) throw new HttpError(404, "Floor not found");
  await submit(
    res,
    "/admin/floors?done=saved",
    async () => content.saveFloor(actor(res), id, readForm(floorForm(floor.zones.map((zone) => zone.zoneId)), req.body)),
    async (errors) => res.render("admin/floors", await floorsPage({ id, values: req.body, errors })),
  );
};

/* The mall itself */

const settingsPage = (values: Values, errors: Record<string, string> = {}) => ({
  layout: "admin", title: "Savdo markazi sozlamalari", section: { settings: true }, values, errors,
});

export const showSettings: RequestHandler = async (req, res) => {
  const mall = await findMall();
  const values = {
    name_uz: mall?.name.uz,
    name_ru: mall?.name.ru,
    about_uz: mall?.about.uz,
    about_ru: mall?.about.ru,
    address_uz: mall?.address.uz,
    address_ru: mall?.address.ru,
    hours_uz: mall?.workingHours.uz,
    hours_ru: mall?.workingHours.ru,
    phone: mall?.phone,
    telegramUrl: mall?.telegramUrl,
    mapUrl: mall?.mapUrl,
  };
  res.render("admin/settings", { ...settingsPage(values), notice: notice(req) });
};

export const sendSettings: RequestHandler = (req, res) =>
  submit(
    res,
    "/admin/settings?done=saved",
    async () => content.saveSettings(actor(res), readForm(settingsForm, req.body)),
    async (errors) => res.render("admin/settings", settingsPage(req.body, errors)),
  );
