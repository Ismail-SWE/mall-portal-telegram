import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import { AuditLog, Category, Floor, MallSettings, Promotion, Store } from "../../src/models/index.js";
import { searchStores } from "../../src/services/searchService.js";
import { startTestDb } from "../helpers/db.js";
import { loggedIn, prepareAdmin } from "../helpers/admin.js";

let stop: () => Promise<void>;
const app = createApp();
let admin: Awaited<ReturnType<typeof loggedIn>>;

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
  await prepareAdmin();
  await seedDemo();
  admin = await loggedIn(app);
});
afterAll(async () => stop());
beforeEach(async () => {
  await AuditLog.deleteMany({});
});

const store = (slug: string) => Store.findOne({ slug }).orFail();
const journal = async () => (await AuditLog.find().sort({ _id: 1 }).lean()).map((entry) => `${entry.action} ${entry.entityType} ${entry.entityName}`);

// The form of a record as the page shows it, so that a test changes only what it is about.
async function formOf(path: string): Promise<Record<string, string>> {
  const html = (await admin.get(path)).text;
  const main = html.slice(html.indexOf('class="panel"'), html.indexOf("Saqlash</button>"));
  const plain = (text = "") => text.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#x3D;/g, "=");
  const fields: Record<string, string> = {};
  for (const [tag] of main.matchAll(/<input[^>]*>/g)) {
    const name = /name="([^"]*)"/.exec(tag)![1]!;
    if (name !== "csrf" && (!tag.includes('type="radio"') || tag.includes(" checked"))) fields[name] = plain(/value="([^"]*)"/.exec(tag)?.[1]);
  }
  for (const [, name, value] of main.matchAll(/<textarea[^>]*name="([^"]*)"[^>]*>([^<]*)</g)) fields[name!] = plain(value);
  for (const [, name, options] of main.matchAll(/<select[^>]*name="([^"]*)"[^>]*>([\s\S]*?)<\/select>/g)) {
    fields[name!] = /value="([^"]*)" selected/.exec(options!)?.[1] ?? "";
  }
  return fields;
}

async function newStore(changes: object = {}) {
  const category = await Category.findOne({ slug: "shoes" }).orFail();
  return {
    name_uz: "Oq qayiq", name_ru: "Белая лодка", description_uz: "Poyabzal", description_ru: "Обувь", hours_uz: "", hours_ru: "",
    categoryId: String(category._id), zoneId: "z-1-07", keywords: "kema, sharf", phone: "90 123-45-67", telegramUrl: "@oqqayiq",
    imageUrl: "/img/photos/promo-shoes.webp", ...changes,
  };
}

describe("one change of a store", () => {
  it("is saved with its record, and the site, the map and the search show it at the next request", async () => {
    const { _id } = await store("nike");
    const fields = await formOf(`/admin/stores/${_id}`);
    expect(fields).toMatchObject({ name_uz: "Nike", phone: "+998555000507", zoneId: "z-2-02", imageUrl: "/img/stores/nike.webp" });

    const answer = await admin.post(`/admin/stores/${_id}`, { ...fields, phone: "+998 (91) 222-33-44", keywords: "yugurish, найк" });
    expect([answer.status, answer.headers.location]).toEqual([303, "/admin/stores?done=saved"]);
    expect(await store("nike")).toMatchObject({ phone: "+998912223344" });
    expect(await journal()).toEqual(["update store Nike"]);
    expect(await AuditLog.findOne().lean()).toMatchObject({ adminName: "Sinov Admin", entityId: _id });

    expect((await request(app).get("/uz/stores/nike")).text).toContain("tel:+998912223344");
    expect((await request(app).get("/uz/map?store=nike")).text).toContain("tel:+998912223344");
    expect((await searchStores({ q: "yugurish", lang: "uz" })).map((found) => found.slug)).toEqual(["nike"]);
  });

  it("is not saved when its record cannot be saved", async () => {
    const { _id, phone } = await store("nike");
    const fields = await formOf(`/admin/stores/${_id}`);
    const broken = vi.spyOn(AuditLog, "create").mockRejectedValue(new Error("no journal"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const answer = await admin.post(`/admin/stores/${_id}`, { ...fields, phone: "+998900000000" });
    broken.mockRestore();
    log.mockRestore();
    expect(answer.status).toBe(500);
    expect((await store("nike")).phone).toBe(phone);
    expect(await journal()).toEqual([]);
  });

  it("saving without a difference records nothing", async () => {
    for (const path of [`stores/${(await store("nike"))._id}`, `promotions/${(await Promotion.findOne({ type: "store" }).orFail())._id}`, `categories/${(await Category.findOne().orFail())._id}`, "settings"]) {
      const answer = await admin.post(`/admin/${path}`, await formOf(`/admin/${path}`));
      expect([path, answer.status]).toEqual([path, 303]);
    }
    expect(await journal()).toEqual([]);
  });

  it("wrong fields are explained, what was typed stays, and nothing is saved", async () => {
    const before = (await store("nike")).toObject();
    const wrong = {
      name_uz: "  ", phone: "12345", telegramUrl: "https://evil.example/nike", imageUrl: "https://evil.example/a.png",
      hours_uz: "10-22", zoneId: "z-1-01", name_ru: '"><script>alert(1)</script>',
    };
    const path = `/admin/stores/${before._id}`;
    const fields = await formOf(path);
    const answer = await admin.post(path, { ...fields, ...wrong });
    expect(answer.status).toBe(422);
    for (const text of ["To&#x27;ldiring", "O&#x27;zbekiston raqamini", "@nom yoki", "Rasmni ro&#x27;yxatdan"]) expect(answer.text).toContain(text);
    expect(answer.text).toContain('value="12345"');
    expect(answer.text).not.toContain("<script>alert");
    expect((await admin.post(path, { ...fields, hours_uz: "10-22" })).text).toContain("Ikki tilda ham yozing");
    expect((await admin.post(path, { ...fields, zoneId: "z-1-01" })).text).toContain("Bu joy band");
    expect((await store("nike")).toObject()).toEqual(before);
    expect(await journal()).toEqual([]);
  });

  it("a name without a letter is refused, and control characters are not saved", async () => {
    const { _id } = await store("nike");
    const fields = await formOf(`/admin/stores/${_id}`);
    for (const name_uz of ["'''", "\u200b"]) expect((await admin.post(`/admin/stores/${_id}`, { ...fields, name_uz })).status).toBe(422);
    await admin.post(`/admin/stores/${_id}`, { ...fields, description_uz: "Sport\u0000\n kiyimi" }).expect(303);
    expect((await store("nike")).description.uz).toBe("Sport kiyimi");
  });

  it("fields that are not in the form are ignored", async () => {
    const { _id } = await store("nike");
    await admin.post(`/admin/stores/${_id}`, { ...(await formOf(`/admin/stores/${_id}`)), slug: "hacked", isActive: "", searchKey: "x" }).expect(303);
    expect(await store("nike")).toMatchObject({ isActive: true });
  });

  it("unknown and impossible records are 404", async () => {
    const nothing = await admin.get("/admin/yoq");
    expect([nothing.status, nothing.headers["content-security-policy"]?.includes("script-src 'self'")]).toEqual([404, true]);
    expect(nothing.text).toContain("Admin panelga qaytish");
    for (const id of ["000000000000000000000000", "abc", "[object Object]"]) {
      expect((await admin.get(`/admin/stores/${id}`)).status).toBe(404);
      expect((await admin.post(`/admin/stores/${id}/delete`)).status).toBe(404);
    }
  });
});

describe("the 25th store and places", () => {
  it("two stores for one free place at the same moment: only one gets it", async () => {
    const answers = await Promise.all([
      admin.post("/admin/stores", await newStore()),
      admin.post("/admin/stores", await newStore({ name_uz: "Детский мир" })),
    ]);
    expect(answers.map((answer) => answer.status).sort()).toEqual([303, 422]);
    expect(answers.find((answer) => answer.status === 422)!.text).toContain("Bu joy band");
    expect(await Store.countDocuments({ zoneId: "z-1-07" })).toBe(1);
    expect(await journal()).toHaveLength(1);
    await Store.deleteOne({ zoneId: "z-1-07" });
  });

  it("a new store appears in the catalogue and on its place of the map", async () => {
    await admin.post("/admin/stores", await newStore()).expect(303);
    expect(await store("oq-qayiq")).toMatchObject({ phone: "+998901234567", telegramUrl: "https://t.me/oqqayiq", isActive: true });
    expect((await request(app).get("/uz/stores")).text).toContain("/uz/stores/oq-qayiq");
    const map = (await request(app).get("/ru/map?store=oq-qayiq")).text;
    expect(map).toMatch(/data-store="oq-qayiq"[^>]*data-zone="z-1-07"[^>]*aria-current="true"/);
    expect(await journal()).toEqual(["create store Oq qayiq"]);
  });

  it("a hidden store whose place was given away needs a new place", async () => {
    const { _id } = await store("oq-qayiq");
    await admin.post(`/admin/stores/${_id}/hide`).expect(303);
    expect((await request(app).get("/uz/stores/oq-qayiq")).status).toBe(404);
    // Pressing twice is one change.
    await admin.post(`/admin/stores/${_id}/hide`).expect(303);
    await admin.post("/admin/stores", await newStore({ name_uz: "Oq qayiq" })).expect(303);

    const refused = await admin.post(`/admin/stores/${_id}/show`);
    expect(refused.status).toBe(422);
    expect(refused.text).toContain("joyi band");
    expect((await Store.findById(_id).orFail()).isActive).toBe(false);

    const page = (await admin.get(`/admin/stores/${_id}`)).text;
    expect(page).toContain("Avvalgi joyini boshqa do'kon egallagan");
    await admin.post(`/admin/stores/${_id}`, { ...(await formOf(`/admin/stores/${_id}`)), zoneId: "z-2-14" }).expect(303);
    await admin.post(`/admin/stores/${_id}/show`).expect(303);
    expect(await journal()).toEqual(["deactivate store Oq qayiq", "create store Oq qayiq", "update store Oq qayiq", "activate store Oq qayiq"]);
    expect((await store("oq-qayiq-2")).zoneId).toBe("z-1-07");
  });

  it("is deleted only without promotions", async () => {
    const promoted = await Promotion.findOne({ type: "store" }).orFail();
    const refused = await admin.post(`/admin/stores/${promoted.storeId}/delete`);
    expect(refused.status).toBe(422);
    expect(refused.text).toContain("aksiyalari bor");
    expect(await Store.exists({ _id: promoted.storeId })).toBeTruthy();
    for (const slug of ["oq-qayiq", "oq-qayiq-2"]) await admin.post(`/admin/stores/${(await store(slug))._id}/delete`).expect(303);
    expect(await Store.countDocuments()).toBe(24);
  });
});

describe("categories", () => {
  it("one with stores is neither hidden nor deleted", async () => {
    const { _id } = await Category.findOne({ slug: "shoes" }).orFail();
    for (const action of ["hide", "delete"]) expect((await admin.post(`/admin/categories/${_id}/${action}`)).status).toBe(422);
    expect((await Category.findById(_id).orFail()).isActive).toBe(true);
    expect(await journal()).toEqual([]);
  });

  it("a hidden store still protects its category, and cannot be shown in a hidden one", async () => {
    await admin.post("/admin/categories", { name_uz: "Sovg'alar", name_ru: "Подарки", order: "7" }).expect(303);
    const category = await Category.findOne({ slug: "sovgalar" }).orFail();
    await admin.post("/admin/stores", await newStore({ categoryId: String(category._id) })).expect(303);
    const { _id } = await store("oq-qayiq");
    await admin.post(`/admin/stores/${_id}/hide`).expect(303);
    expect((await admin.post(`/admin/categories/${category._id}/delete`)).status).toBe(422);
    await admin.post(`/admin/categories/${category._id}/hide`).expect(303);
    expect((await admin.post(`/admin/stores/${_id}/show`)).status).toBe(422);
    await admin.post(`/admin/stores/${_id}/delete`).expect(303);
    await admin.post(`/admin/categories/${category._id}/delete`).expect(303);
    expect(await Category.countDocuments()).toBe(6);
  });

  it("deleted while a store is being saved into it: never a store without a category", async () => {
    for (let round = 0; round < 5; round++) {
      const category = await Category.create({ slug: `poyga-${round}`, name: { uz: "Poyga", ru: "Гонка" }, order: 9 });
      await Promise.all([
        admin.post(`/admin/categories/${category._id}/delete`),
        admin.post("/admin/stores", await newStore({ categoryId: String(category._id) })),
      ]);
      const [left, stores] = [await Category.exists({ _id: category._id }), await Store.countDocuments({ categoryId: category._id })];
      expect(Boolean(left)).toBe(stores === 1);
      await Store.deleteMany({ categoryId: category._id });
      await Category.deleteOne({ _id: category._id });
    }
  });
});

describe("promotions", () => {
  const fields = (changes: object = {}) => ({
    title_uz: "Qishki chegirma", title_ru: "Зимняя скидка", terms_uz: "Hammasiga", terms_ru: "На всё", storeId: "",
    imageUrl: "", discountPercent: "15", firstDay: "2026-12-20", lastDay: "2026-12-27", ...changes,
  });

  it("the last day is shown until midnight in Tashkent", async () => {
    await admin.post("/admin/promotions", fields()).expect(303);
    const promotion = await Promotion.findOne({ "title.uz": "Qishki chegirma" }).orFail();
    expect(promotion).toMatchObject({ type: "mall", discountPercent: 15 });
    expect(promotion.startsAt.toISOString()).toBe("2026-12-19T19:00:00.000Z");
    expect(promotion.endsAt.toISOString()).toBe("2026-12-27T19:00:00.000Z");
    expect(await formOf(`/admin/promotions/${promotion._id}`)).toMatchObject({ firstDay: "2026-12-20", lastDay: "2026-12-27" });
  });

  it("can move from the mall to a store and back", async () => {
    const { _id } = await Promotion.findOne({ "title.uz": "Qishki chegirma" }).orFail();
    const nike = await store("nike");
    await admin.post(`/admin/promotions/${_id}`, fields({ storeId: String(nike._id), discountPercent: "" })).expect(303);
    const moved = await Promotion.findById(_id).orFail();
    expect([moved.type, String(moved.storeId), moved.discountPercent]).toEqual(["store", String(nike._id), undefined]);
    await admin.post(`/admin/promotions/${_id}`, fields()).expect(303);
    const back = await Promotion.findById(_id).orFail();
    expect([back.type, back.storeId]).toEqual(["mall", undefined]);
    await admin.post(`/admin/promotions/${_id}/hide`).expect(303);
    await admin.post(`/admin/promotions/${_id}/delete`).expect(303);
    expect(await Promotion.exists({ _id })).toBeNull();
  });

  it("refuses impossible dates, discounts and stores", async () => {
    const wrong = [
      { lastDay: "2026-12-19" }, { firstDay: "2026-02-30" }, { firstDay: "" }, { discountPercent: "0" }, { discountPercent: "91" },
      { discountPercent: "1.5" }, { storeId: "000000000000000000000000" }, { storeId: "nike" },
    ];
    const before = await Promotion.countDocuments();
    for (const change of wrong) expect([change, (await admin.post("/admin/promotions", fields(change))).status]).toEqual([change, 422]);
    expect(await Promotion.countDocuments()).toBe(before);
  });
});

describe("floors and the mall", () => {
  it("only names and numbers of places change, never the places themselves", async () => {
    const floor = await Floor.findOne({ number: 1 }).orFail();
    const labels = Object.fromEntries(floor.zones.map((zone) => [`label_${zone.zoneId}`, zone.label]));
    const send = (changes: object) => admin.post(`/admin/floors/${floor._id}`, { name_uz: "Pastki qavat", name_ru: "Нижний этаж", ...labels, ...changes });
    await send({ "label_z-1-01": "A1", "label_z-9-99": "X", svgKey: "../../etc" }).expect(303);
    const after = await Floor.findOne({ number: 1 }).orFail();
    expect([after.name.uz, after.svgKey, after.zones.length, after.zones[0]!.label]).toEqual(["Pastki qavat", "floor-1", 14, "A1"]);
    expect(after.zones.map((zone) => zone.zoneId)).toEqual(floor.zones.map((zone) => zone.zoneId));
    const twice = await send({ "label_z-1-01": "A1", "label_z-1-02": "A1" });
    expect(twice.status).toBe(422);
    expect(twice.text).toContain("takrorlangan");
  });

  it("the details of the mall change on the site, and dangerous links are refused", async () => {
    const fields = await formOf("/admin/settings");
    await admin.post("/admin/settings", { ...fields, address_uz: "Toshkent, Yangi ko'cha, 5", mapUrl: "https://yandex.uz/maps/-/abc" }).expect(303);
    expect((await request(app).get("/uz/about")).text).toContain("Yangi ko&#x27;cha, 5");
    expect(await journal()).toEqual(["update settings Mohir Mall"]);
    for (const mapUrl of ["javascript:alert(1)", "http://yandex.uz/maps", "https://yandex.uz.evil.example/", "https://evil.example/?https://yandex.uz/"]) {
      expect((await admin.post("/admin/settings", { ...fields, mapUrl })).status).toBe(422);
    }
    expect((await MallSettings.findOne().orFail()).mapUrl).toBe("https://yandex.uz/maps/-/abc");
  });
});

describe("history", () => {
  it("shows who changed what and when, the newest first, page by page", async () => {
    const adminId = new mongoose.Types.ObjectId();
    await AuditLog.insertMany(
      Array.from({ length: 35 }, (_, n) => ({ adminId, adminName: "Kim", action: "update", entityType: "store", entityName: `Yozuv ${n}`, createdAt: new Date(Date.UTC(2026, 10, 25, 17, n)) })),
    );
    const first = (await admin.get("/admin/audit")).text;
    expect(first.indexOf("Yozuv 34")).toBeLessThan(first.indexOf("Yozuv 33"));
    expect(first).toMatch(/<h3>25-noyabr, 2026<\/h3>/);
    expect(first).toContain('datetime="2026-11-25T17:34:00.000Z">22:34<');
    expect(first).toContain("/admin/audit?page&#x3D;2");
    expect(first).not.toContain("Yozuv 4»");
    const second = (await admin.get("/admin/audit?page=2")).text;
    expect(second).toContain("Yozuv 4»");
    expect(second).not.toContain("page&#x3D;3");
    expect((await admin.get("/admin/audit?page[$gt]=1")).status).toBe(200);
  });

  it("says which fields were changed, without their values, and can be filtered", async () => {
    const { _id } = await store("nike");
    await admin.post(`/admin/stores/${_id}`, { ...(await formOf(`/admin/stores/${_id}`)), phone: "+998901112233", description_uz: "Yangi tavsif" }).expect(303);
    await admin.post(`/admin/stores/${_id}/hide`).expect(303);
    await admin.post(`/admin/stores/${_id}/show`).expect(303);
    const [change] = await AuditLog.find({ action: "update" }).lean();
    expect(change!.fields?.toSorted()).toEqual(["description", "phone"]);
    const page = (await admin.get("/admin/audit?entity=store&action=update")).text;
    expect(page).toContain("telefon");
    expect(page).toContain("tahrirlandi");
    expect(page).not.toContain("yashirildi");
    expect(page).not.toContain("998901112233");
    expect((await admin.get("/admin/audit?entity=floor")).text).toContain("Hozircha yozuv yo'q");
    expect((await admin.get("/admin/audit?action[$ne]=update&entity=x")).text).toContain("yashirildi");
  });
});

describe("lists and the first page", () => {
  const names = (html: string) => [...html.matchAll(/<td class="name">[\s\S]*?<span>([^<]*)<\/span><\/a>/g)].map(([, name]) => name!);
  const list = async (query: string) => names((await admin.get(`/admin/stores${query}`)).text);

  it("stores are found by name in any script, and filtered by category, floor and state", async () => {
    expect(await list("")).toHaveLength(24);
    expect(await list(`?q=${encodeURIComponent("НАЙК")}`)).toEqual(["Nike"]);
    const [shoes, floor] = await Promise.all([Category.findOne({ slug: "shoes" }).orFail(), Floor.findOne({ number: 2 }).orFail()]);
    const both = await Store.find({ categoryId: shoes._id, floorId: floor._id });
    expect((await list(`?category=${shoes._id}&floor=${floor._id}`)).sort()).toEqual(both.map((item) => item.name.uz).sort());
    expect(await list("?status=hidden")).toEqual([]);
    expect((await admin.get("/admin/stores?q='")).text).toContain("Jami 24 ta");
    expect((await admin.get("/admin/stores?q=zzzz")).text).toContain("Bunday yozuv topilmadi");
  });

  it("are sorted both ways, and a wrong address shows the whole list", async () => {
    const up = await list("?sort=name");
    expect(up[0]).toBe("Adidas");
    expect(await list("?sort=-name")).toEqual(up.toReversed());
    for (const query of ["?sort=__proto__", "?sort=price&floor=1", "?q[$ne]=1&category[]=x"]) expect(await list(query)).toHaveLength(24);
  });

  it("promotions are filtered by their state", async () => {
    const page = async (query: string) => names((await admin.get(`/admin/promotions${query}`)).text);
    const now = new Date();
    expect(await page("?status=now")).toHaveLength(await Promotion.countDocuments({ isActive: true, startsAt: { $lte: now }, endsAt: { $gt: now } }));
    // An upcoming promotion of a hidden store will not be seen either, and the list says so.
    const nike = await store("nike");
    const day = 86_400_000;
    const soon = await Promotion.create({ type: "store", storeId: nike._id, title: { uz: "Tez orada", ru: "Скоро" }, terms: { uz: "a", ru: "b" }, startsAt: new Date(Date.now() + day), endsAt: new Date(Date.now() + 2 * day), isActive: true });
    expect(await page("?status=soon")).toContain("Tez orada");
    await admin.post(`/admin/stores/${nike._id}/hide`).expect(303);
    expect(await page("?status=hidden")).toContain("Tez orada");
    await admin.post(`/admin/stores/${nike._id}/show`).expect(303);
    await soon.deleteOne();
    expect(await page("?owner=mall")).toHaveLength(await Promotion.countDocuments({ type: "mall" }));
  });

  it("the filters are still there after a change, and nothing else gets into the address", async () => {
    const { _id } = await store("nike");
    const change = (back: string) => admin.post(`/admin/stores/${_id}/show`, { back });
    expect((await change("q=nike&sort=-name")).headers.location).toBe("/admin/stores?q=nike&sort=-name&done=shown");
    for (const back of ["//evil.example", "q=1\r\nX: y", "q=#x"]) expect((await change(back)).headers.location).toBe("/admin/stores?done=shown");
  });

  it("the first page counts what shoppers see, and a free place opens a new store there", async () => {
    const page = (await admin.get("/admin")).text;
    const numbers = [...page.matchAll(/<strong>(\d+)<\/strong> <small>/g)].map(([, number]) => Number(number));
    expect([numbers[0], numbers[1], numbers[3]]).toEqual([24, 6, 4]);
    expect(page).toContain("/admin/stores/new?zoneId=z-1-07");
    expect(await formOf("/admin/stores/new?zoneId=z-1-07")).toMatchObject({ zoneId: "z-1-07" });
    // A taken place is not offered.
    expect(await formOf("/admin/stores/new?zoneId=z-1-01")).toMatchObject({ zoneId: "" });
  });
});
