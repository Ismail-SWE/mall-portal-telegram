import type { Action, EntityType } from "../../services/auditService.js";

// The words of the admin panel for fields, records and actions: the same in the forms, the messages and the history.

// Fields of the forms. "_uz" and "_ru" are added by fieldLabel().
const FIELDS: Record<string, string> = {
  name: "Nomi", description: "Tavsif", hours: "Ish vaqti", workingHours: "Ish vaqti", categoryId: "Kategoriya", zoneId: "Joyi",
  keywords: "Qidiruv so'zlari", phone: "Telefon", telegramUrl: "Telegram", imageUrl: "Rasm", order: "Tartib raqami",
  title: "Sarlavha", terms: "Shartlari", storeId: "Kimning aksiyasi", discountPercent: "Chegirma", firstDay: "Birinchi kuni",
  lastDay: "Oxirgi kuni", startsAt: "Birinchi kuni", endsAt: "Oxirgi kuni", about: "Biz haqimizda", address: "Manzil",
  mapUrl: "Xaritadagi havola", zones: "Joy raqamlari", login: "Login", password: "Parol",
  coupons: "Kuponlar", couponOn: "Kupon", couponLimit: "Kuponlar soni", couponLastDay: "Ishlatish muddati", couponRules: "Qo'shimcha shart",
  couponsPaused: "Tarqatish to'xtatildi", couponsResumed: "Tarqatish davom ettirildi", couponsCancelled: "Kuponlar bekor qilindi",
  couponUndone: "Bitta kuponning ishlatilgani qaytarildi", couponCancelled: "Bitta kupon bekor qilindi",
  cashierStopped: "Kassir to'xtatildi", cashierResumed: "Kassir yana ishlaydi",
};

export function fieldLabel(field: string): string {
  if (field.startsWith("label_")) return `Joy ${field.slice("label_z-".length)}`;
  const [, name = field, language] = /^(.+)_(uz|ru)$/.exec(field) ?? [];
  const label = FIELDS[name] ?? name;
  return language ? `${label}, ${language === "uz" ? "o'zbekcha" : "ruscha"}` : label;
}

export const ENTITIES: Record<EntityType, string> = {
  store: "Do'kon", category: "Kategoriya", promotion: "Aksiya", floor: "Qavat", settings: "Sozlamalar", admin: "Admin", coupons: "Kupon", cashier: "Kassir",
};

export const ACTIONS: Record<Action, { text: string; filter: string; icon: string; tone: string }> = {
  create: { text: "qo'shildi", filter: "Qo'shilgan", icon: "plus", tone: "good" },
  update: { text: "tahrirlandi", filter: "Tahrirlangan", icon: "edit", tone: "plain" },
  activate: { text: "saytda ko'rsatildi", filter: "Ko'rsatilgan", icon: "show", tone: "good" },
  deactivate: { text: "yashirildi", filter: "Yashirilgan", icon: "hide", tone: "plain" },
  delete: { text: "o'chirildi", filter: "O'chirilgan", icon: "delete", tone: "bad" },
  login: { text: "Panelga kirdi", filter: "Kirish", icon: "login", tone: "plain" },
  logout: { text: "Paneldan chiqdi", filter: "Chiqish", icon: "logout", tone: "plain" },
};
