import { existsSync } from "node:fs";
import mongoose from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { updateBrands } from "../../scripts/brands-lib.js";
import { updateContacts } from "../../scripts/contacts-lib.js";
import { updatePictures } from "../../scripts/pictures-lib.js";
import { addMoreStores } from "../../scripts/more-stores-lib.js";
import { mallSettings } from "../../scripts/seed-data.js";
import { addPromotions, hidePromotions, seedDemo } from "../../scripts/seed-lib.js";
import { connectDb } from "../../src/db.js";
import { AuditLog, Category, Floor, MallSettings, Promotion, Store } from "../../src/models/index.js";
import { findActivePromotions } from "../../src/services/promotionService.js";
import { searchStores } from "../../src/services/searchService.js";
import { startTestDb } from "../helpers/db.js";

let stop: () => Promise<void>;

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
});
afterAll(async () => stop());

describe("seed", () => {
  it("can run twice without copies and keeps edited data", async () => {
    // 6 categories + 2 floors + 24 stores + 1 mall + 9 promotions
    expect(await seedDemo(new Date("2026-12-23T12:00:00Z"))).toBe(42);
    await Store.updateOne({ slug: "tom-ford" }, { phone: "+998901112233" });
    await MallSettings.updateOne({}, { phone: "+998901112244" });
    const promotion = await Promotion.findOne().orFail();
    await Promotion.updateOne({ _id: promotion._id }, { "title.uz": "Tahrirlangan" });
    // Another day: the dates differ, but nothing may be added or changed.
    expect(await seedDemo(new Date("2026-12-24T12:00:00Z"))).toBe(0);
    expect(await MallSettings.countDocuments()).toBe(1);
    expect(await Promotion.countDocuments()).toBe(9);
    expect((await MallSettings.findOne().orFail()).phone).toBe("+998901112244");
    const after = await Promotion.findById(promotion._id).orFail();
    expect(after.title.uz).toBe("Tahrirlangan");
    expect(after.startsAt).toEqual(promotion.startsAt);
    expect(await Category.countDocuments()).toBe(6);
    expect(await Floor.countDocuments()).toBe(2);
    expect(await Store.countDocuments()).toBe(24);
    expect((await Store.findOne({ slug: "tom-ford" }).orFail()).phone).toBe("+998901112233");
  });

  it("has active, future and expired promotions of both types", async () => {
    const typesOn = async (now: string) =>
      (await findActivePromotions({ now: new Date(now) })).map((promotion) => promotion.type).sort();
    const active = [...Array(4).fill("mall"), ...Array(3).fill("store")];
    expect(await typesOn("2026-12-23T12:00:00Z")).toEqual(active);
    // Late on 10 January 2027 in Tashkent, while the project is being reviewed.
    expect(await typesOn("2027-01-10T18:59:59Z")).toEqual(active);
    expect(await Promotion.countDocuments({ startsAt: { $gt: new Date("2027-01-10T19:00:00Z") } })).toBe(1);
    expect(await Promotion.countDocuments({ endsAt: { $lte: new Date("2026-12-23T12:00:00Z") } })).toBe(1);
  });
});

describe("newer promotions", () => {
  // The live database: only the first six.
  it("are added once, and the old ones stay as they are", async () => {
    await Promotion.deleteMany({ _id: { $gte: "de3000000000000000000007" } });
    const before = await Promotion.find().sort({ _id: 1 }).lean();
    expect(before).toHaveLength(6);
    const day = new Date("2026-12-23T12:00:00Z");
    expect(await addPromotions(day)).toBe(3);
    expect(await addPromotions(day)).toBe(0);
    expect(await Promotion.find().sort({ _id: 1 }).limit(6).lean()).toEqual(before);
  });

  it("one that was taken off the site is switched off once, and the others stay", async () => {
    const lego = await Promotion.create({
      _id: "de300000000000000000000a", type: "mall", title: { uz: "LEGO", ru: "LEGO" }, terms: { uz: "-", ru: "-" },
      startsAt: new Date("2026-12-20T19:00:00Z"), endsAt: new Date("2027-01-20T19:00:00Z"),
    });
    const others = await Promotion.countDocuments({ isActive: true, _id: { $ne: lego._id } });
    expect(await hidePromotions()).toBe(1);
    expect(await hidePromotions()).toBe(0);
    expect((await Promotion.findById(lego._id).orFail()).isActive).toBe(false);
    expect(await Promotion.countDocuments({ isActive: true })).toBe(others);
    await lego.deleteOne();
  });
});

describe("demo contacts", () => {
  it("replace only the invented phones and address, once", async () => {
    const gucci = { slug: "gucci" };
    const before = (await Store.findOne({ slug: "tom-ford" }).orFail()).phone;
    await Store.updateOne(gucci, { phone: "+998900000004" });
    await MallSettings.updateOne({}, { phone: "+998900000000", "address.uz": "Toshkent, Namuna ko'chasi, 1 (demo manzil)" });

    expect(await updateContacts()).toBe(3);
    expect((await Store.findOne(gucci).orFail()).phone).toBe("+998555000507");
    // This number was edited by hand in the first test.
    expect((await Store.findOne({ slug: "tom-ford" }).orFail()).phone).toBe(before);
    const mall = await MallSettings.findOne().orFail();
    expect(mall.phone).toBe("+998555000507");
    expect(mall.address.uz).toBe("Toshkent, Maxtumquli ko'chasi, 112");
    expect(mall.address.ru).toBe("Ташкент, улица Махтумкули, 112");
    expect(await updateContacts()).toBe(0);
  });
});

describe("demo pictures", () => {
  it("are different for every store, and every file exists", async () => {
    const records = [...(await Store.find().lean()), ...(await Promotion.find().lean())];
    const pictures = [...records.map((record) => record.imageUrl), (await MallSettings.findOne().orFail()).heroImageUrl];
    expect(new Set(pictures).size).toBe(34);
    expect(pictures.filter((picture) => !existsSync(`public${picture}`))).toEqual([]);
    // Large screens get a bigger copy of every promotion photo.
    const large = (await Promotion.find().lean()).map((promotion) => promotion.imageUrl!.replace(".webp", "-large.webp"));
    expect(large.filter((picture) => !existsSync(`public${picture}`))).toEqual([]);
  });

  it("replace only the old drawings and store photos, once", async () => {
    await Store.updateMany({}, { imageUrl: "/img/demo/men.svg" });
    await Store.updateOne({ slug: "safia" }, { imageUrl: "/img/photos/safia.webp" });
    await Store.updateOne({ slug: "chanel" }, { imageUrl: "https://example.com/own.webp" });
    await Promotion.updateMany({}, { imageUrl: "/img/demo/women.svg", $unset: { discountPercent: 1 } });
    await MallSettings.updateOne({}, { heroImageUrl: "/img/demo/mall.svg" });

    expect(await updatePictures()).toBe(23 + 9 + 1);
    expect(await updatePictures()).toBe(0);
    expect((await Store.findOne({ slug: "nike" }).orFail()).imageUrl).toBe("/img/stores/nike.webp");
    expect((await Store.findOne({ slug: "safia" }).orFail()).imageUrl).toBe("/img/stores/safia.webp");
    expect((await Store.findOne({ slug: "chanel" }).orFail()).imageUrl).toBe("https://example.com/own.webp");
    expect((await Promotion.findOne({ "title.ru": "Скидка 20% на шарфы" }).orFail()).discountPercent).toBe(20);
    expect(await Promotion.countDocuments({ discountPercent: { $exists: true } })).toBe(3);
  });
});

describe("brands", () => {
  it("replace the invented stores once, and keep their place, phone and promotions", async () => {
    // Back to what the live database holds now.
    const old = ["sarbon", "nafis", "bolajon", "qadam", "gulbahor", "nur", "bekzoda", "polvon", "kamalak", "yurgin", "nuron", "zilola"];
    const men = await Category.findOne({ slug: "men" }).orFail();
    await Store.deleteMany({ zoneId: { $gte: "z-1-08", $not: /^z-2-0[1-7]$/ } });
    const before = await Store.find().sort({ zoneId: 1 }).lean();
    expect(before).toHaveLength(12);
    for (const [index, store] of before.entries()) {
      await Store.collection.updateOne({ _id: store._id }, { $set: { slug: old[index], name: { uz: "Eski", ru: "Старый" }, categoryId: men._id } });
    }
    await Category.deleteOne({ slug: "sweets" });
    await MallSettings.updateOne({}, { "about.uz": "Mohir Mall — o'quv loyihasi uchun o'ylab topilgan savdo markazi: 2 qavat, 12 do'kon, kiyim, oyoq kiyim va kosmetika." });

    // 1 category + 12 stores + 1 mall
    expect(await updateBrands()).toBe(14);
    expect(await updateBrands()).toBe(0);

    const after = await Store.find().sort({ zoneId: 1 }).lean();
    const kept = (store: (typeof after)[number]) => [String(store._id), store.slug, store.zoneId, String(store.floorId), store.phone, store.isActive];
    expect(after.map(kept)).toEqual(before.map(kept));
    const sweets = await Category.findOne({ slug: "sweets" }).orFail();
    const cafes = await Store.find({ categoryId: sweets._id }).sort({ slug: 1 }).lean();
    expect(cafes.map((store) => store.name.uz)).toEqual(["BlackBerry", "Safia", "Starbucks"]);
    const scarves = await Promotion.findOne({ "title.ru": "Скидка 20% на шарфы" }).orFail();
    expect((await Store.findById(scarves.storeId).orFail()).slug).toBe("gucci");
    expect((await MallSettings.findOne().orFail()).about.uz).toContain("Brendlar namuna uchun");
  });
});

describe("database rules", () => {
  it("accepts a discount from 1 to 90 percent, whole numbers only", async () => {
    const check = (discountPercent?: number) => new Promotion({ discountPercent }).validate(["discountPercent"]);
    for (const good of [1, 90, undefined]) await check(good);
    for (const bad of [0, 91, 12.5, -20]) await expect(check(bad)).rejects.toThrow("discountPercent");
  });

  it("does not allow two active stores in one zone", async () => {
    const taken = await Store.findOne({ slug: "tom-ford" }).lean().orFail();
    const copy = Store.create({ ...taken, _id: undefined, slug: "second" });
    await expect(copy).rejects.toMatchObject({ code: 11000 });
  });

  it("rolls the change back when the journal record fails", async () => {
    const before = (await Store.findOne({ slug: "tom-ford" }).orFail()).phone;
    const attempt = mongoose.connection.transaction(async (session) => {
      await Store.updateOne({ slug: "tom-ford" }, { phone: "+998900000098" }, { session });
      // No required fields, so this write fails.
      await new AuditLog({}).save({ session });
    });
    await expect(attempt).rejects.toThrow("validation failed");
    expect((await Store.findOne({ slug: "tom-ford" }).orFail()).phone).toBe(before);
  });
});

describe("more stores", () => {
  // The live database: 7 zones on a floor and the first 12 stores.
  beforeAll(async () => {
    await Store.deleteMany({ zoneId: { $gte: "z-1-08", $not: /^z-2-0[1-7]$/ } });
    await Floor.updateMany({}, { $push: { zones: { $each: [], $slice: 7 } } });
    await Floor.updateOne({ number: 1 }, { $set: { "zones.0.label": "A1" } });
    await MallSettings.updateOne({}, { "about.uz": mallSettings.about.uz.replace("24 do'kon", "12 do'kon") });
  });

  it("changes nothing at all when one of the new zones is already taken", async () => {
    const gucci = await Store.findOne({ slug: "gucci" }).orFail();
    await Store.updateOne({ _id: gucci._id }, { zoneId: "z-1-13" });
    await expect(addMoreStores()).rejects.toThrow("duplicate key");
    expect(await Store.countDocuments()).toBe(12);
    expect((await Floor.findOne({ number: 1 }).orFail()).zones).toHaveLength(7);
    await Store.updateOne({ _id: gucci._id }, { zoneId: gucci.zoneId });
  });

  it("are added once, each in its own free zone, and the old records stay as they are", async () => {
    const before = await Store.find().sort({ slug: 1 }).lean();
    // 14 zones + 12 stores + 1 mall
    expect(await addMoreStores()).toBe(27);
    expect(await addMoreStores()).toBe(0);

    expect(await Store.find({ slug: { $in: before.map((store) => store.slug) } }).sort({ slug: 1 }).lean()).toEqual(before);
    expect((await MallSettings.findOne().orFail()).about.uz).toContain("24 do'kon");
    for (const floor of await Floor.find().lean()) {
      const zones = floor.zones.map((zone) => zone.zoneId);
      expect(new Set(zones).size).toBe(14);
      expect(zones.at(-1)).toBe(`z-${floor.number}-14`);
      const taken = (await Store.find({ floorId: floor._id }).lean()).map((store) => store.zoneId);
      expect(zones.filter((zone) => !taken.includes(zone))).toEqual([`z-${floor.number}-07`, `z-${floor.number}-14`]);
    }
    expect((await Floor.findOne({ number: 1 }).orFail()).zones[0]!.label).toBe("A1");
    for (const category of await Category.find()) expect(await Store.countDocuments({ categoryId: category._id })).toBe(4);
  });

  it("can be found by the spellings people use, in Latin and Cyrillic", async () => {
    const words = { "hugo-boss": "хуго босс", prada: "прада", pandora: "пандора", lego: "лего", chicco: "чикко", carters: "картерс", ecco: "экко", timberland: "тимберленд", geox: "геокс", loccitane: "локситан", "yves-rocher": "ив роше", godiva: "годива" };
    for (const [slug, word] of Object.entries(words)) expect((await searchStores({ q: word, lang: "ru" }))[0]?.slug, word).toBe(slug);
    for (const word of ["l'occitane", "loccitane", "L’Occitane"]) expect((await searchStores({ q: word, lang: "uz" }))[0]?.slug, word).toBe("loccitane");
  });
});
