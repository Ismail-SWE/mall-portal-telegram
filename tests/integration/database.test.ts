import { existsSync } from "node:fs";
import mongoose from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { updateContacts } from "../../scripts/contacts-lib.js";
import { updatePictures } from "../../scripts/pictures-lib.js";
import { seedDemo } from "../../scripts/seed-lib.js";
import { connectDb } from "../../src/db.js";
import { AuditLog, Category, Floor, MallSettings, Promotion, Store } from "../../src/models/index.js";
import { findActivePromotions } from "../../src/services/promotionService.js";
import { startTestDb } from "../helpers/db.js";

let stop: () => Promise<void>;

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
});
afterAll(async () => stop());

describe("seed", () => {
  it("can run twice without copies and keeps edited data", async () => {
    // 5 categories + 2 floors + 12 stores + 1 mall + 6 promotions
    expect(await seedDemo(new Date("2026-12-23T12:00:00Z"))).toBe(26);
    await Store.updateOne({ slug: "sarbon" }, { phone: "+998901112233" });
    await MallSettings.updateOne({}, { phone: "+998901112244" });
    const promotion = await Promotion.findOne().orFail();
    await Promotion.updateOne({ _id: promotion._id }, { "title.uz": "Tahrirlangan" });
    // Another day: the dates differ, but nothing may be added or changed.
    expect(await seedDemo(new Date("2026-12-24T12:00:00Z"))).toBe(0);
    expect(await MallSettings.countDocuments()).toBe(1);
    expect(await Promotion.countDocuments()).toBe(6);
    expect((await MallSettings.findOne().orFail()).phone).toBe("+998901112244");
    const after = await Promotion.findById(promotion._id).orFail();
    expect(after.title.uz).toBe("Tahrirlangan");
    expect(after.startsAt).toEqual(promotion.startsAt);
    expect(await Category.countDocuments()).toBe(5);
    expect(await Floor.countDocuments()).toBe(2);
    expect(await Store.countDocuments()).toBe(12);
    expect((await Store.findOne({ slug: "sarbon" }).orFail()).phone).toBe("+998901112233");
  });

  it("has active, future and expired promotions of both types", async () => {
    const typesOn = async (now: string) =>
      (await findActivePromotions({ now: new Date(now) })).map((promotion) => promotion.type).sort();
    expect(await typesOn("2026-12-23T12:00:00Z")).toEqual(["mall", "mall", "store", "store"]);
    // Late on 10 January 2027 in Tashkent, while the project is being reviewed.
    expect(await typesOn("2027-01-10T18:59:59Z")).toEqual(["mall", "mall", "store", "store"]);
    expect(await Promotion.countDocuments({ startsAt: { $gt: new Date("2027-01-10T19:00:00Z") } })).toBe(1);
    expect(await Promotion.countDocuments({ endsAt: { $lte: new Date("2026-12-23T12:00:00Z") } })).toBe(1);
  });
});

describe("demo contacts", () => {
  it("replace only the invented phones and address, once", async () => {
    const nafis = { slug: "nafis" };
    const before = (await Store.findOne({ slug: "sarbon" }).orFail()).phone;
    await Store.updateOne(nafis, { phone: "+998900000004" });
    await MallSettings.updateOne({}, { phone: "+998900000000", "address.uz": "Toshkent, Namuna ko'chasi, 1 (demo manzil)" });

    expect(await updateContacts()).toBe(3);
    expect((await Store.findOne(nafis).orFail()).phone).toBe("+998555000507");
    // This number was edited by hand in the first test.
    expect((await Store.findOne({ slug: "sarbon" }).orFail()).phone).toBe(before);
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
    expect(new Set(pictures).size).toBe(19);
    expect(pictures.filter((picture) => !existsSync(`public${picture}`))).toEqual([]);
  });

  it("replace only the old drawings and store photos, once", async () => {
    await Store.updateMany({}, { imageUrl: "/img/demo/men.svg" });
    await Store.updateOne({ slug: "zilola" }, { imageUrl: "/img/photos/zilola.webp" });
    await Store.updateOne({ slug: "nur" }, { imageUrl: "https://example.com/own.webp" });
    await Promotion.updateMany({}, { imageUrl: "/img/demo/women.svg", $unset: { discountPercent: 1 } });
    await MallSettings.updateOne({}, { heroImageUrl: "/img/demo/mall.svg" });

    expect(await updatePictures()).toBe(11 + 6 + 1);
    expect(await updatePictures()).toBe(0);
    expect((await Store.findOne({ slug: "polvon" }).orFail()).imageUrl).toBe("/img/3d/polvon.webp");
    expect((await Store.findOne({ slug: "zilola" }).orFail()).imageUrl).toBe("/img/3d/zilola.webp");
    expect((await Store.findOne({ slug: "nur" }).orFail()).imageUrl).toBe("https://example.com/own.webp");
    expect((await Promotion.findOne({ "title.ru": "Скидка 20% на шарфы" }).orFail()).discountPercent).toBe(20);
    expect(await Promotion.countDocuments({ discountPercent: { $exists: true } })).toBe(2);
  });
});

describe("database rules", () => {
  it("accepts a discount from 1 to 90 percent, whole numbers only", async () => {
    const check = (discountPercent?: number) => new Promotion({ discountPercent }).validate(["discountPercent"]);
    for (const good of [1, 90, undefined]) await check(good);
    for (const bad of [0, 91, 12.5, -20]) await expect(check(bad)).rejects.toThrow("discountPercent");
  });

  it("does not allow two active stores in one zone", async () => {
    const taken = await Store.findOne({ slug: "sarbon" }).lean().orFail();
    const copy = Store.create({ ...taken, _id: undefined, slug: "second" });
    await expect(copy).rejects.toMatchObject({ code: 11000 });
  });

  it("rolls the change back when the journal record fails", async () => {
    const before = (await Store.findOne({ slug: "sarbon" }).orFail()).phone;
    const attempt = mongoose.connection.transaction(async (session) => {
      await Store.updateOne({ slug: "sarbon" }, { phone: "+998900000098" }, { session });
      // No required fields, so this write fails.
      await new AuditLog({}).save({ session });
    });
    await expect(attempt).rejects.toThrow("validation failed");
    expect((await Store.findOne({ slug: "sarbon" }).orFail()).phone).toBe(before);
  });
});
