import type { ClientSession, Document, Model, Types } from "mongoose";
import { requireDb } from "../db.js";
import { FormError } from "../lib/formError.js";
import { HttpError } from "../lib/httpError.js";
import { normalize } from "../lib/normalize.js";
import { addDays, startOfDay } from "../lib/tashkentTime.js";
import { Cashier, Category, Floor, MallSettings, Promotion, Store } from "../models/index.js";
import type { CategoryInput, FloorInput, PromotionInput, SettingsInput, StoreInput } from "../validators/adminForms.js";
import { type Actor, withAudit } from "./auditService.js";
import { dropCampaign, saveCampaign } from "./couponAdmin.js";
import { prepareCoupons } from "./couponService.js";
import { searchFields } from "./searchFields.js";

// Everything the admin panel changes. Each function is one transaction together with its audit record (auditService.ts).

const PLACE_TAKEN = "Bu joy band. Boshqa joyni tanlang";

// Reads a record that this change only depends on, and touches it. If somebody else changes or deletes it at the same
// moment, MongoDB sees the conflict and one of the two starts again. Without the touch a store could be saved into a
// category that is being deleted.
async function hold<T>(model: Model<T>, id: string | Types.ObjectId, session: ClientSession) {
  return model.findByIdAndUpdate(id, { $inc: { __v: 1 } }, { session, returnDocument: "after", timestamps: false });
}

// The record the admin is changing; 404 when it was deleted meanwhile.
async function take<T>(model: Model<T>, id: string, session: ClientSession) {
  const record = await model.findById(id).session(session);
  if (!record) throw new HttpError(404, "Record not found");
  return record;
}

// The parts of the record that are different now, for the history. Asked before saving. The rest follows from these by itself.
const FOLLOWS = ["searchText", "searchKey", "floorId", "type"];
const changed = (record: Document) => [...new Set(record.directModifiedPaths().map((path) => path.split(".")[0]!))].filter((path) => !FOLLOWS.includes(path));

// Two admins at the same moment: the unique rules of the database let only one through.
function explainDuplicate(error: unknown): never {
  const { code, keyPattern } = (error ?? {}) as { code?: unknown; keyPattern?: object };
  if (code !== 11000) throw error;
  throw new FormError(keyPattern && "zoneId" in keyPattern ? { zoneId: PLACE_TAKEN, form: PLACE_TAKEN } : { form: "Saqlanmadi. Yana bir marta urinib ko'ring" });
}

// The part of the address that never changes later: "Детский мир" gives "detskiy-mir", a second one "detskiy-mir-2".
async function freeSlug(model: Model<any>, name: string, session: ClientSession): Promise<string> {
  const base = normalize(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40).replace(/-$/, "") || "yangi";
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (!(await model.exists({ slug }).session(session))) return slug;
  }
}

/* Stores */

// The place must exist and be free, the category must be shown. The database rule repeats the first check for changes at the same moment.
async function checkPlace(store: { _id: Types.ObjectId; zoneId: string; categoryId: Types.ObjectId | string }, session: ClientSession) {
  const category = await hold(Category, store.categoryId, session);
  if (!category?.isActive) throw new FormError({ categoryId: "Faol kategoriyani tanlang", form: "Do'kon kategoriyasi faol emas" });
  if (await Store.exists({ _id: { $ne: store._id }, zoneId: store.zoneId, isActive: true }).session(session)) {
    throw new FormError({ zoneId: PLACE_TAKEN, form: "Do'konning joyi band. Avval bo'sh joyni tanlab saqlang" });
  }
}

export async function saveStore(actor: Actor, id: string | null, input: StoreInput): Promise<void> {
  await withAudit(actor, async (session) => {
    const store = id ? await take(Store, id, session) : new Store({ slug: await freeSlug(Store, input.name.uz, session) });
    const floor = await Floor.findOne({ "zones.zoneId": { $eq: input.zoneId } }).session(session);
    if (!floor) throw new FormError({ zoneId: "Joyni tanlang" });
    store.set({ ...input, floorId: floor._id, ...searchFields(input) });
    await checkPlace(store, session);
    if (!store.isModified()) return null;
    const fields = id ? changed(store) : undefined;
    await store.save({ session });
    return { fields, action: id ? "update" : "create", entityType: "store", entityId: store._id, entityName: store.name.uz };
  }).catch(explainDuplicate);
}

export async function setStoreActive(actor: Actor, id: string, isActive: boolean): Promise<void> {
  await withAudit(actor, async (session) => {
    const store = await take(Store, id, session);
    if (store.isActive === isActive) return null;
    if (isActive) await checkPlace(store, session);
    store.isActive = isActive;
    await store.save({ session });
    return { action: isActive ? "activate" : "deactivate", entityType: "store", entityId: store._id, entityName: store.name.uz };
  }).catch(explainDuplicate);
}

export async function deleteStore(actor: Actor, id: string): Promise<void> {
  await withAudit(actor, async (session) => {
    const store = await take(Store, id, session);
    if (await Promotion.exists({ storeId: store._id }).session(session)) {
      throw new FormError({ form: "Bu do'konning aksiyalari bor. Avval ularni o'chiring yoki do'konni yashiring" });
    }
    if (await Cashier.exists({ storeId: store._id }).session(session)) {
      throw new FormError({ form: "Bu do'konga kassir biriktirilgan. Do'konni yashiring: kassirlari ham kira olmaydi" });
    }
    await store.deleteOne({ session });
    return { action: "delete", entityType: "store", entityId: store._id, entityName: store.name.uz };
  });
}

/* Categories */

export async function saveCategory(actor: Actor, id: string | null, input: CategoryInput): Promise<void> {
  await withAudit(actor, async (session) => {
    const category = id ? await take(Category, id, session) : new Category({ slug: await freeSlug(Category, input.name.uz, session) });
    category.set(input);
    if (!category.isModified()) return null;
    const fields = id ? changed(category) : undefined;
    await category.save({ session });
    return { fields, action: id ? "update" : "create", entityType: "category", entityId: category._id, entityName: category.name.uz };
  }).catch(explainDuplicate);
}

export async function setCategoryActive(actor: Actor, id: string, isActive: boolean): Promise<void> {
  await withAudit(actor, async (session) => {
    const category = await take(Category, id, session);
    if (category.isActive === isActive) return null;
    if (!isActive && (await Store.exists({ categoryId: category._id, isActive: true }).session(session))) {
      throw new FormError({ form: "Bu kategoriyada faol do'konlar bor. Avval ularni boshqa kategoriyaga o'tkazing" });
    }
    category.isActive = isActive;
    await category.save({ session });
    return { action: isActive ? "activate" : "deactivate", entityType: "category", entityId: category._id, entityName: category.name.uz };
  });
}

export async function deleteCategory(actor: Actor, id: string): Promise<void> {
  await withAudit(actor, async (session) => {
    const category = await take(Category, id, session);
    // Hidden stores count too: they would be left without a category.
    if (await Store.exists({ categoryId: category._id }).session(session)) {
      throw new FormError({ form: "Bu kategoriyada do'konlar bor (yashirilganlari ham hisobda). Avval ularni boshqa kategoriyaga o'tkazing" });
    }
    await category.deleteOne({ session });
    return { action: "delete", entityType: "category", entityId: category._id, entityName: category.name.uz };
  });
}

/* Promotions */

export async function savePromotion(actor: Actor, id: string | null, input: PromotionInput): Promise<void> {
  const { firstDay, lastDay, coupons, ...rest } = input;
  if (coupons) await prepareCoupons();
  await withAudit(actor, async (session) => {
    const promotion = id ? await take(Promotion, id, session) : new Promotion();
    const store = input.storeId ? await hold(Store, input.storeId, session) : null;
    if (input.storeId && !store) throw new FormError({ storeId: "Do'konni tanlang" });
    promotion.set({
      ...rest,
      type: input.storeId ? "store" : "mall",
      startsAt: startOfDay(firstDay),
      // The day after the last day, because endsAt itself is not included.
      endsAt: startOfDay(addDays(lastDay, 1)),
    });
    const newCoupons = await saveCampaign(promotion, coupons, store?.name, session);
    if (!promotion.isModified() && !newCoupons) return null;
    const fields = id ? [...changed(promotion), ...(newCoupons ? ["coupons"] : [])] : undefined;
    await promotion.save({ session });
    return { fields, action: id ? "update" : "create", entityType: "promotion", entityId: promotion._id, entityName: promotion.title.uz };
  });
}

export async function setPromotionActive(actor: Actor, id: string, isActive: boolean): Promise<void> {
  await withAudit(actor, async (session) => {
    const promotion = await take(Promotion, id, session);
    if (promotion.isActive === isActive) return null;
    promotion.isActive = isActive;
    await promotion.save({ session });
    return { action: isActive ? "activate" : "deactivate", entityType: "promotion", entityId: promotion._id, entityName: promotion.title.uz };
  });
}

export async function deletePromotion(actor: Actor, id: string): Promise<void> {
  await withAudit(actor, async (session) => {
    const promotion = await take(Promotion, id, session);
    await dropCampaign(promotion._id, session);
    await promotion.deleteOne({ session });
    return { action: "delete", entityType: "promotion", entityId: promotion._id, entityName: promotion.title.uz };
  });
}

/* Floors and the mall */

// Only the name and the numbers of the places. The places themselves come from the drawing in the code.
export async function saveFloor(actor: Actor, id: string, input: FloorInput): Promise<void> {
  await withAudit(actor, async (session) => {
    const floor = await take(Floor, id, session);
    floor.set("name", input.name);
    for (const zone of floor.zones) zone.label = input.labels.get(zone.zoneId) ?? zone.label;
    if (!floor.isModified()) return null;
    const fields = changed(floor);
    await floor.save({ session });
    return { fields, action: "update", entityType: "floor", entityId: floor._id, entityName: floor.name.uz };
  });
}

export async function saveSettings(actor: Actor, input: SettingsInput): Promise<void> {
  await withAudit(actor, async (session) => {
    const mall = (await MallSettings.findOne().session(session)) ?? new MallSettings();
    const isNew = mall.isNew;
    mall.set(input);
    if (!mall.isModified()) return null;
    const fields = isNew ? undefined : changed(mall);
    await mall.save({ session });
    return { fields, action: isNew ? "create" : "update", entityType: "settings", entityId: mall._id, entityName: mall.name.uz };
  });
}

/* Lists for the pages, hidden records included */

export async function readStores() {
  await requireDb();
  return Store.find().sort({ zoneId: 1, isActive: -1 }).lean();
}

export async function readCategories() {
  await requireDb();
  return Category.find().sort({ order: 1, _id: 1 }).lean();
}

export async function readFloors() {
  await requireDb();
  return Floor.find().sort({ number: 1 }).lean();
}

export async function readPromotions() {
  await requireDb();
  return Promotion.find().sort({ endsAt: -1, _id: 1 }).lean();
}
