import type { RequestHandler } from "express";
import { daysBetween, tashkentDay } from "../../lib/tashkentTime.js";
import { listAudit } from "../../services/auditService.js";
import { readCategories, readFloors, readStores } from "../../services/contentService.js";
import { findActivePromotions } from "../../services/promotionService.js";
import { auditList } from "../../validators/adminLists.js";
import { ACTIONS, ENTITIES, fieldLabel } from "./labels.js";
import { address, options } from "./lists.js";

const time = new Intl.DateTimeFormat("ru", { timeStyle: "short", timeZone: "Asia/Tashkent" });
const date = new Intl.DateTimeFormat("uz", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Tashkent" });

type Entries = Awaited<ReturnType<typeof listAudit>>["entries"];

function present(entry: Entries[number]) {
  const { text, icon, tone } = ACTIONS[entry.action];
  const session = entry.action === "login" || entry.action === "logout";
  return {
    time: time.format(entry.createdAt),
    exact: entry.createdAt.toISOString(),
    admin: entry.adminName,
    // A login is about the admin, whose name stands in the row anyway.
    entity: session ? "" : (ENTITIES[entry.entityType as keyof typeof ENTITIES] ?? entry.entityType),
    name: session ? "" : entry.entityName,
    text, icon, tone,
    fields: entry.fields?.map((field) => fieldLabel(field).toLowerCase()).join(", "),
  };
}

// The records of one Tashkent day under one title. They arrive sorted by time.
function byDay(entries: Entries, now = new Date()) {
  const days: { title: string; entries: ReturnType<typeof present>[] }[] = [];
  let last = "";
  for (const entry of entries) {
    const day = tashkentDay(entry.createdAt);
    if (day !== last) {
      const ago = daysBetween(entry.createdAt, now);
      days.push({ title: ago === 0 ? "Bugun" : ago === 1 ? "Kecha" : date.format(entry.createdAt), entries: [] });
      last = day;
    }
    days.at(-1)!.entries.push(present(entry));
  }
  return days;
}

export const showDashboard: RequestHandler = async (_req, res) => {
  const [stores, categories, floors, promotions, { entries }] = await Promise.all([
    readStores(), readCategories(), readFloors(), findActivePromotions(), listAudit({ size: 6 }),
  ]);
  const active = stores.filter((store) => store.isActive);
  const plans = floors.map((floor) => {
    const places = floor.zones.map((zone) => {
      const store = active.find((item) => item.zoneId === zone.zoneId);
      return { zoneId: zone.zoneId, label: zone.label, id: store?._id, name: store?.name.uz };
    });
    return { name: floor.name.uz, places, taken: places.filter((place) => place.id).length, total: places.length };
  });
  const hiddenStores = stores.length - active.length;
  const hiddenCategories = categories.filter((category) => !category.isActive).length;
  res.render("admin/home", {
    layout: "admin",
    title: "Boshqaruv paneli",
    section: { home: true },
    figures: [
      { url: "/admin/stores", icon: "stores", number: active.length, name: "Do'konlar", more: hiddenStores ? `yana ${hiddenStores} ta yashirilgan` : "hammasi saytda" },
      { url: "/admin/categories", icon: "categories", number: categories.length - hiddenCategories, name: "Kategoriyalar", more: hiddenCategories ? `yana ${hiddenCategories} ta yashirilgan` : "hammasi saytda" },
      { url: "/admin/promotions?status=now", icon: "promotions", number: promotions.length, name: "Faol aksiyalar", more: "hozir saytda ko'rinadi" },
      { url: "#joylar", icon: "place", number: plans.reduce((sum, plan) => sum + plan.total - plan.taken, 0), name: "Bo'sh joylar", more: `jami ${plans.reduce((sum, plan) => sum + plan.total, 0)} ta joydan` },
    ],
    plans,
    days: byDay(entries),
  });
};

export const showAudit: RequestHandler = async (req, res) => {
  const { page, ...params } = auditList.parse(req.query);
  const { entries, more } = await listAudit({ page, entityType: params.entity, action: params.action });
  res.render("admin/audit", {
    layout: "admin",
    title: "O'zgarishlar tarixi",
    section: { audit: true },
    days: byDay(entries),
    filtered: Boolean(params.entity || params.action),
    filters: {
      entities: options(ENTITIES, params.entity),
      actions: options(Object.fromEntries(Object.entries(ACTIONS).map(([action, { filter }]) => [action, filter])), params.action),
    },
    newer: page > 1 && `?${address({ ...params, page: page - 1 })}`,
    older: more && `?${address({ ...params, page: page + 1 })}`,
  });
};
