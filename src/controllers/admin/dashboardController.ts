import type { RequestHandler } from "express";
import { type Entry, listAudit } from "../../services/auditService.js";
import { readCategories, readStores } from "../../services/contentService.js";
import { findActivePromotions } from "../../services/promotionService.js";

const ENTITIES: Record<string, string> = {
  store: "Do'kon", category: "Kategoriya", promotion: "Aksiya", floor: "Qavat", settings: "Sozlamalar", admin: "Admin",
};
const ACTIONS: Record<Entry["action"], string> = {
  create: "qo'shildi", update: "tahrirlandi", delete: "o'chirildi", activate: "yoqildi", deactivate: "yashirildi", login: "panelga kirdi", logout: "paneldan chiqdi",
};

const moment = new Intl.DateTimeFormat("ru", { dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Tashkent" });

const present = (entry: Awaited<ReturnType<typeof listAudit>>["entries"][number]) => ({
  time: moment.format(entry.createdAt),
  admin: entry.adminName,
  action: ACTIONS[entry.action],
  entity: ENTITIES[entry.entityType] ?? entry.entityType,
  name: entry.entityName,
});

export const showDashboard: RequestHandler = async (_req, res) => {
  const [stores, categories, promotions, { entries }] = await Promise.all([readStores(), readCategories(), findActivePromotions(), listAudit(1, 5)]);
  const hidden = stores.filter((store) => !store.isActive).length;
  res.render("admin/home", {
    layout: "admin",
    title: "Bosh sahifa",
    section: { home: true },
    cards: [
      { url: "/admin/stores", number: stores.length - hidden, name: "faol do'kon", more: hidden ? `${hidden} ta yashirilgan` : "" },
      { url: "/admin/categories", number: categories.filter((category) => category.isActive).length, name: "faol kategoriya" },
      { url: "/admin/promotions", number: promotions.length, name: "aksiya hozir ko'rinadi" },
    ],
    entries: entries.map(present),
  });
};

export const showAudit: RequestHandler = async (req, res) => {
  const page = /^[1-9]\d{0,4}$/.test(String(req.query.page)) ? Number(req.query.page) : 1;
  const { entries, more } = await listAudit(page);
  res.render("admin/audit", {
    layout: "admin",
    title: "O'zgarishlar tarixi",
    section: { audit: true },
    entries: entries.map(present),
    newer: page > 1 && page - 1,
    older: more && page + 1,
  });
};
