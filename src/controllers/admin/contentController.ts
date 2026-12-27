import type { RequestHandler } from "express";
import { couponsMode } from "../../config/env.js";
import { HttpError } from "../../lib/httpError.js";
import { PICTURES } from "../../lib/pictures.js";
import { addDays, tashkentDay } from "../../lib/tashkentTime.js";
import { fresh } from "../../lib/version.js";
import { actor } from "../../middleware/adminSession.js";
import * as content from "../../services/contentService.js";
import { listCampaigns } from "../../services/couponAdmin.js";
import { findMall } from "../../services/mallService.js";
import { categoryForm, floorForm, MOST_COUPONS, promotionForm, readForm, settingsForm, storeForm } from "../../validators/adminForms.js";
import { promotionList, storeList } from "../../validators/adminLists.js";
import { promotionDates } from "../present.js";
import { crud, notice, problems, submit, type Values } from "./crud.js";
import { address, column, matcher, options, sorted } from "./lists.js";

type Item<T extends (...args: any) => Promise<any[]>> = Awaited<ReturnType<T>>[number];
type Store = Item<typeof content.readStores>;
type Category = Item<typeof content.readCategories>;
type Campaign = Item<typeof listCampaigns>;
type Promotion = Item<typeof content.readPromotions> & { campaign?: Campaign };

// While coupons are switched off, nothing asks for them.
const readCampaigns = async (): Promise<Campaign[]> => (couponsMode() === "off" ? [] : listCampaigns());

const byId = async <T extends { _id: unknown }>(list: Promise<T[]>, id: string) => (await list).find((item) => String(item._id) === id);

// The ready pictures in two groups, and before them the present one of the record if it is not among them.
function pictures(chosen: unknown, current?: string | null) {
  const tile = (value: string) => ({ value, url: fresh(value), name: value.split("/").at(-1)!.replace(/^promo-|\.\w+$/g, ""), selected: value === chosen });
  const group = (title: string, list: string[]) => ({ title, pictures: list.map(tile) });
  return {
    chosenPicture: PICTURES.includes(String(chosen)) || chosen === current ? chosen && fresh(String(chosen)) : undefined,
    pictureGroups: [
      ...(current && !PICTURES.includes(current) ? [group("Hozirgi rasm", [current])] : []),
      group("Umumiy suratlar", PICTURES.filter((picture) => picture.startsWith("/img/photos/"))),
      group("Do'kon suratlari", PICTURES.filter((picture) => picture.startsWith("/img/stores/"))),
    ],
  };
}

export const storesAdmin = crud<Store>({
  path: "stores",
  title: "Do'konlar",
  newTitle: "Yangi do'kon",
  one: "Do'kon",
  list: async (query) => {
    const params = storeList.parse(query);
    const [stores, categories, floors] = await Promise.all([content.readStores(), content.readCategories(), content.readFloors()]);
    const places = new Map(floors.flatMap((floor) => floor.zones.map((zone) => [zone.zoneId, { floor: floor.name.uz, label: zone.label }])));
    const matches = matcher(params.q);
    const rows = stores
      .map((store) => ({
        store,
        id: store._id,
        name: store.name.uz,
        picture: store.imageUrl && fresh(store.imageUrl),
        category: categories.find((category) => category._id.equals(store.categoryId))?.name.uz ?? "",
        place: places.get(store.zoneId),
        hidden: !store.isActive,
      }))
      .filter(
        ({ store, category }) =>
          (!matches || matches(store.name.uz, store.name.ru, category, ...store.keywords)) &&
          (!params.category || String(store.categoryId) === params.category) &&
          (!params.floor || String(store.floorId) === params.floor) &&
          (!params.status || store.isActive === (params.status === "shown")),
      );
    return {
      params,
      back: address({ ...params, sort: params.sort === "place" ? "" : params.sort }),
      filtered: Boolean(matches || params.category || params.floor || params.status),
      total: stores.length,
      rows: sorted(rows, params.sort, {
        place: ({ store }) => store.zoneId,
        name: ({ name }) => name,
        category: ({ category }) => category,
        changed: ({ store }) => store.updatedAt.getTime(),
      }).map(({ store: _store, ...row }) => row),
      columns: { name: column(params, "name", "Do'kon"), category: column(params, "category", "Kategoriya"), place: column(params, "place", "Joyi") },
      filters: {
        categories: categories.map((category) => ({ value: category._id, name: category.name.uz, selected: String(category._id) === params.category })),
        floors: floors.map((floor) => ({ value: floor._id, name: floor.name.uz, selected: String(floor._id) === params.floor })),
        statuses: options({ shown: "Saytda", hidden: "Yashirilgan" }, params.status),
        sorts: options(
          { place: "Joyi bo'yicha", "-place": "Joyi, teskari", name: "Nomi, A dan Z ga", "-name": "Nomi, Z dan A ga", category: "Kategoriya bo'yicha", "-category": "Kategoriya, teskari", "-changed": "Oxirgi o'zgarganlar" },
          params.sort,
        ),
      },
    };
  },
  find: (id) => byId(content.readStores(), id),
  name: (store) => store.name.uz,
  isActive: (store) => store.isActive,
  values: (store, query) => ({
    name_uz: store?.name.uz,
    name_ru: store?.name.ru,
    description_uz: store?.description.uz,
    description_ru: store?.description.ru,
    hours_uz: store?.workingHours?.uz,
    hours_ru: store?.workingHours?.ru,
    categoryId: store && String(store.categoryId),
    // From a free place on the first page of the panel. The list of the form holds only free places, so any other text chooses nothing.
    zoneId: store ? store.zoneId : (query as Values | undefined)?.zoneId,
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
          .map((zone) => ({ value: zone.zoneId, name: `${zone.label} (${floor.name.uz})`, selected: zone.zoneId === values.zoneId })),
      })),
      // A hidden store whose place was given to another one.
      lostPlace: Boolean(record && taken.has(record.zoneId)),
      ...pictures(values.imageUrl, record?.imageUrl),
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
  one: "Kategoriya",
  list: async () => {
    const [categories, stores] = await Promise.all([content.readCategories(), content.readStores()]);
    return {
      rows: categories.map((category) => ({
        id: category._id,
        name: category.name.uz,
        nameRu: category.name.ru,
        order: category.order,
        stores: stores.filter((store) => store.isActive && category._id.equals(store.categoryId)).length,
        hidden: !category.isActive,
      })),
    };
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
const lastDay = (promotion: { endsAt: Date }) => tashkentDay(new Date(promotion.endsAt.getTime() - 1));

const STATES = { now: "Hozir ko'rinadi", soon: "Boshlanmagan", over: "Tugagan", hidden: "Yashirilgan" };

function promotionState(promotion: Promotion, now = new Date()): keyof typeof STATES {
  if (!promotion.isActive) return "hidden";
  if (promotion.endsAt <= now) return "over";
  return promotion.startsAt > now ? "soon" : "now";
}

export const promotionsAdmin = crud<Promotion>({
  path: "promotions",
  title: "Aksiyalar",
  newTitle: "Yangi aksiya",
  one: "Aksiya",
  list: async (query) => {
    const params = promotionList.parse(query);
    const [promotions, stores, campaigns] = await Promise.all([content.readPromotions(), content.readStores(), readCampaigns()]);
    const matches = matcher(params.q);
    const rows = promotions
      .map((promotion) => {
        const store = stores.find((item) => promotion.storeId?.equals(item._id));
        const state = promotionState(promotion);
        // Its store is hidden, so shoppers do not see the promotion either, now or when it begins.
        const storeHidden = (state === "now" || state === "soon") && store?.isActive === false;
        return {
          promotion,
          state: storeHidden ? "hidden" : state,
          id: promotion._id,
          name: promotion.title.uz,
          picture: promotion.imageUrl && fresh(promotion.imageUrl),
          owner: promotion.type === "store" ? (store?.name.uz ?? "Do'kon topilmadi") : "Savdo markazi",
          coupons: campaigns.some(({ promotionId }) => promotionId.equals(promotion._id)),
          discount: promotion.discountPercent && `−${promotion.discountPercent}%`,
          dates: promotionDates(promotion.startsAt, promotion.endsAt, "uz"),
          status: storeHidden ? "Do'koni yashirilgan" : STATES[state],
          hidden: !promotion.isActive,
        };
      })
      .filter(
        ({ promotion, owner, state }) =>
          (!matches || matches(promotion.title.uz, promotion.title.ru, owner)) && (!params.owner || promotion.type === params.owner) && (!params.status || state === params.status),
      );
    return {
      params,
      back: address({ ...params, sort: params.sort === "-end" ? "" : params.sort }),
      filtered: Boolean(matches || params.owner || params.status),
      total: promotions.length,
      rows: sorted(rows, params.sort, { end: ({ promotion }) => promotion.endsAt.getTime(), name: ({ name }) => name }).map(({ promotion: _promotion, ...row }) => ({ ...row, live: row.state === "now" })),
      columns: { name: column(params, "name", "Aksiya"), end: column(params, "end", "Muddati") },
      filters: {
        owners: options({ mall: "Savdo markazi", store: "Do'konlar" }, params.owner),
        statuses: options(STATES, params.status),
        sorts: options({ "-end": "Kech tugaydigan", end: "Tez tugaydigan", name: "Nomi, A dan Z ga", "-name": "Nomi, Z dan A ga" }, params.sort),
      },
    };
  },
  find: async (id) => {
    const promotion = await byId(content.readPromotions(), id);
    return promotion && { ...promotion, campaign: (await readCampaigns()).find(({ promotionId }) => promotionId.equals(promotion._id)) };
  },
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
    couponOn: promotion?.campaign && "1",
    couponLimit: promotion?.campaign?.limit ?? 500,
    couponLastDay: promotion?.campaign ? lastDay({ endsAt: promotion.campaign.useUntil }) : undefined,
    couponRules_uz: promotion?.campaign?.rules?.uz,
    couponRules_ru: promotion?.campaign?.rules?.ru,
  }),
  choices: async (values, record) => ({
    stores: (await content.readStores()).map((store) => ({
      value: store._id,
      name: store.isActive ? store.name.uz : `${store.name.uz} (yashirilgan)`,
      selected: String(store._id) === values.storeId,
    })),
    ...pictures(values.imageUrl, record?.imageUrl),
    coupons: couponsMode() !== "off" && { campaign: record?.campaign, over: record?.campaign?.status === "cancelled", most: MOST_COUPONS },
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
        problems: mine && problems(mine.errors, `f${floor.number}-`),
        prefix: `f${floor.number}-`,
        places: floor.zones.map((zone) => ({
          field: `label_${zone.zoneId}`,
          prefix: `f${floor.number}-`,
          label: values[`label_${zone.zoneId}`],
          error: mine?.errors[`label_${zone.zoneId}`],
          store: stores.find((store) => store.isActive && store.zoneId === zone.zoneId)?.name.uz,
        })),
      };
    }),
  };
}

export const showFloors: RequestHandler = async (req, res) => {
  res.render("admin/floors", { ...(await floorsPage()), notice: notice(req, "Qavat") });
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
  layout: "admin", title: "Savdo markazi sozlamalari", section: { settings: true }, values, errors, problems: problems(errors),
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
  res.render("admin/settings", { ...settingsPage(values), notice: notice(req, "Sozlamalar") });
};

export const sendSettings: RequestHandler = (req, res) =>
  submit(
    res,
    "/admin/settings?done=saved",
    async () => content.saveSettings(actor(res), readForm(settingsForm, req.body)),
    async (errors) => res.render("admin/settings", settingsPage(req.body, errors)),
  );
