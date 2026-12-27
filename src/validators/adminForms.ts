import { z } from "zod";
import { FormError } from "../lib/formError.js";
import { PICTURES } from "../lib/pictures.js";
import { startOfDay } from "../lib/tashkentTime.js";
import { MAP_URL } from "../models/MallSettings.js";

const FILL = "To'ldiring";

// One line of text: several spaces, line breaks and invisible control characters become one space.
const line = z.string({ error: FILL }).transform((text) => text.replace(/[\s\p{Cc}]+/gu, " ").trim());
const text = (max: number) => line.pipe(z.string().min(1, FILL).max(max, `Ko'pi bilan ${max} ta belgi`));
// An empty field means "not given".
const orNothing = <T extends z.ZodType<unknown, string>>(schema: T) =>
  line.transform((value) => value || undefined).pipe(z.union([z.undefined(), schema]));
const optionalText = (max: number) => line.pipe(z.string().max(max, `Ko'pi bilan ${max} ta belgi`));

const id = z.string({ error: "Tanlang" }).regex(/^[0-9a-f]{24}$/, "Tanlang");

// "+998 90 123-45-67", "998901234567" and "901234567" are the same number.
const phone = line.transform((value, context) => {
  if (!value) return undefined;
  const digits = value.replace(/[\s()+-]/g, "");
  const number = /^\d{9}$/.test(digits) ? `998${digits}` : digits;
  if (/^998\d{9}$/.test(number)) return `+${number}`;
  context.addIssue({ code: "custom", message: "O'zbekiston raqamini kiriting: +998 90 123 45 67" });
  return z.NEVER;
});

// "@name", "t.me/name" and the full address are the same account.
const telegram = line.transform((value, context) => {
  if (!value) return undefined;
  const name = /^(?:@|(?:https?:\/\/)?t\.me\/)?([a-z]\w{3,31})\/?$/i.exec(value)?.[1];
  if (name) return `https://t.me/${name}`;
  context.addIssue({ code: "custom", message: "@nom yoki https://t.me/nom ko'rinishida kiriting" });
  return z.NEVER;
});

const mapUrl = line.transform((value, context) => {
  if (!value) return undefined;
  const url = URL.parse(value)?.href;
  if (url && url.length <= 2000 && MAP_URL.test(url)) return url;
  context.addIssue({ code: "custom", message: "Yandex yoki Google xaritasidagi https:// havolani kiriting" });
  return z.NEVER;
});

// Only a ready picture, or the one the record has already. Never an address typed by hand.
const picture = (current?: string | null) =>
  z.string({ error: "Rasmni ro'yxatdan tanlang" })
    .refine((value) => value === "" || value === current || PICTURES.includes(value), "Rasmni ro'yxatdan tanlang")
    .transform((value) => value || undefined);

const day = z.string({ error: "Sanani tanlang" }).refine((value) => {
  if (!/^20\d\d-\d\d-\d\d$/.test(value)) return false;
  try {
    return Boolean(startOfDay(value));
  } catch {
    return false;
  }
}, "Sanani tanlang");

// A name of apostrophes or invisible signs could be neither seen nor searched.
const name = text(80).refine((value) => /[\p{L}\p{N}]/u.test(value), "Kamida bitta harf yoki raqam yozing");
const names = { name_uz: name, name_ru: name };

export const storeForm = (currentPicture?: string | null) =>
  z
    .object({
      ...names,
      description_uz: text(500),
      description_ru: text(500),
      hours_uz: optionalText(80),
      hours_ru: optionalText(80),
      categoryId: id,
      zoneId: z.string({ error: "Joyni tanlang" }).regex(/^z-\d{1,2}-\d{2}$/, "Joyni tanlang"),
      keywords: optionalText(1000),
      phone,
      telegramUrl: telegram,
      imageUrl: picture(currentPicture),
    })
    .transform((form, context) => {
      if (Boolean(form.hours_uz) !== Boolean(form.hours_ru)) {
        context.addIssue({ code: "custom", path: [form.hours_uz ? "hours_ru" : "hours_uz"], message: "Ikki tilda ham yozing yoki ikkalasini bo'sh qoldiring" });
        return z.NEVER;
      }
      // "|" separates the words inside the search text (src/services/searchFields.ts).
      const keywords = [...new Set(form.keywords.replaceAll("|", " ").split(",").map((word) => word.trim()).filter(Boolean))];
      return {
        name: { uz: form.name_uz, ru: form.name_ru },
        description: { uz: form.description_uz, ru: form.description_ru },
        workingHours: form.hours_uz ? { uz: form.hours_uz, ru: form.hours_ru } : undefined,
        categoryId: form.categoryId,
        zoneId: form.zoneId,
        keywords,
        phone: form.phone,
        telegramUrl: form.telegramUrl,
        imageUrl: form.imageUrl,
      };
    });
export type StoreInput = z.output<ReturnType<typeof storeForm>>;

export const categoryForm = z
  .object({ ...names, order: line.pipe(z.string().regex(/^\d{1,3}$/, "0 dan 999 gacha son")).transform(Number) })
  .transform((form) => ({ name: { uz: form.name_uz, ru: form.name_ru }, order: form.order }));
export type CategoryInput = z.output<typeof categoryForm>;

export type CouponInput = { limit: number; lastDay: string; rules?: { uz: string; ru: string } };
export const MOST_COUPONS = 20_000;

type CouponFields = { firstDay: string; couponPart?: string; couponOn?: string; couponLimit?: string; couponLastDay?: string; couponRules_uz?: string; couponRules_ru?: string };

// undefined: the form had no such part. null: the promotion has no coupons.
function readCoupons(form: CouponFields, context: z.RefinementCtx): CouponInput | null | undefined {
  if (!form.couponPart) return undefined;
  if (!form.couponOn) return null;
  const wrong = (field: string, message: string) => context.addIssue({ code: "custom", path: [field], message });
  const limit = /^\d{1,5}$/.test(form.couponLimit ?? "") ? Number(form.couponLimit) : 0;
  if (limit < 1 || limit > MOST_COUPONS) wrong("couponLimit", `1 dan ${MOST_COUPONS} gacha butun son`);
  const lastDay = day.safeParse(form.couponLastDay).data;
  if (!lastDay) wrong("couponLastDay", "Sanani tanlang");
  else if (lastDay < form.firstDay) wrong("couponLastDay", "Aksiya boshlanishidan oldin bo'lmasin");
  const [uz, ru] = [form.couponRules_uz ?? "", form.couponRules_ru ?? ""];
  if (Boolean(uz) !== Boolean(ru)) wrong(uz ? "couponRules_ru" : "couponRules_uz", "Ikki tilda ham yozing yoki ikkalasini bo'sh qoldiring");
  return { limit, lastDay: lastDay ?? "", rules: uz && ru ? { uz, ru } : undefined };
}

export const promotionForm = (currentPicture?: string | null) =>
  z
    .object({
      title_uz: text(120),
      title_ru: text(120),
      terms_uz: text(500),
      terms_ru: text(500),
      // "" = a promotion of the whole mall.
      storeId: orNothing(id),
      imageUrl: picture(currentPicture),
      discountPercent: orNothing(z.string().regex(/^([1-9]|[1-8]\d|90)$/, "1 dan 90 gacha butun son yoki bo'sh")),
      firstDay: day,
      lastDay: day,
      // Only while coupons are switched on (couponsMode): "couponPart" says that the form had this part at all.
      couponPart: z.string().optional(),
      couponOn: z.string().optional(),
      couponLimit: optionalText(10).optional(),
      couponLastDay: z.string().optional(),
      couponRules_uz: optionalText(200).optional(),
      couponRules_ru: optionalText(200).optional(),
    })
    .transform((form, context) => {
      // Days are written as 2026-12-27, so the order of the texts is the order of the days.
      if (form.lastDay < form.firstDay) {
        context.addIssue({ code: "custom", path: ["lastDay"], message: "Tugash kuni boshlanish kunidan oldin bo'lmasin" });
        return z.NEVER;
      }
      const coupons = readCoupons(form, context);
      return {
        storeId: form.storeId,
        title: { uz: form.title_uz, ru: form.title_ru },
        terms: { uz: form.terms_uz, ru: form.terms_ru },
        imageUrl: form.imageUrl,
        discountPercent: form.discountPercent ? Number(form.discountPercent) : undefined,
        firstDay: form.firstDay,
        lastDay: form.lastDay,
        coupons,
      };
    });
export type PromotionInput = z.output<ReturnType<typeof promotionForm>>;

const cashierFields = { name: text(60), storeId: id };
export const cashierForm = z.object(cashierFields);
export const newCashierForm = z.object({
  ...cashierFields,
  login: line.transform((value) => value.toLowerCase()).pipe(z.string().regex(/^[a-z0-9][a-z0-9-]{2,30}$/, "3 dan 31 tagacha lotin harfi, raqam yoki chiziqcha")),
});
export type CashierInput = z.output<typeof cashierForm>;

// The labels arrive as label_z-1-01, label_z-1-02...: exactly the places this floor has.
export const floorForm = (zoneIds: string[]) =>
  z
    .object({
      ...names,
      ...Object.fromEntries(zoneIds.map((zoneId) => [`label_${zoneId}`, text(8)])),
    })
    .transform((form, context) => {
      const labels = new Map(zoneIds.map((zoneId) => [zoneId, (form as Record<string, string>)[`label_${zoneId}`]!]));
      const seen = new Set<string>();
      for (const [zoneId, label] of labels) {
        if (seen.has(label)) context.addIssue({ code: "custom", path: [`label_${zoneId}`], message: "Bu raqam takrorlangan" });
        seen.add(label);
      }
      return { name: { uz: form.name_uz as string, ru: form.name_ru as string }, labels };
    });
export type FloorInput = z.output<ReturnType<typeof floorForm>>;

export const settingsForm = z
  .object({
    ...names,
    about_uz: text(1000),
    about_ru: text(1000),
    address_uz: text(200),
    address_ru: text(200),
    hours_uz: text(80),
    hours_ru: text(80),
    phone,
    telegramUrl: telegram,
    mapUrl,
  })
  .transform((form) => ({
    name: { uz: form.name_uz, ru: form.name_ru },
    about: { uz: form.about_uz, ru: form.about_ru },
    address: { uz: form.address_uz, ru: form.address_ru },
    workingHours: { uz: form.hours_uz, ru: form.hours_ru },
    phone: form.phone,
    telegramUrl: form.telegramUrl,
    mapUrl: form.mapUrl,
  }));
export type SettingsInput = z.output<typeof settingsForm>;

// The first problem of every field.
export function readForm<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body ?? {});
  if (result.success) return result.data;
  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) fields[String(issue.path[0] ?? "form")] ??= issue.message;
  throw new FormError(fields);
}
