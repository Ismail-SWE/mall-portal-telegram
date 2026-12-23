import { Types } from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { connectDb } from "../../src/db.js";
import { Promotion, Store } from "../../src/models/index.js";
import { findActivePromotions } from "../../src/services/promotionService.js";
import { startTestDb } from "../helpers/db.js";

let stop: () => Promise<void>;
let openStore: Types.ObjectId;

const text = (value: string) => ({ uz: value, ru: value });

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
  const [open, closed] = await Store.create(
    [true, false].map((isActive) => ({
      slug: isActive ? "open" : "closed",
      name: text(isActive ? "Open" : "Closed"),
      description: text("-"),
      categoryId: new Types.ObjectId(),
      floorId: new Types.ObjectId(),
      zoneId: "z",
      isActive,
      searchText: "-",
      searchKey: "-",
    })),
  );
  openStore = open!._id;

  // The last day is 27 December in Tashkent (ARCHITECTURE 3.6).
  const dates = { startsAt: new Date("2026-12-19T19:00:00Z"), endsAt: new Date("2026-12-27T19:00:00Z") };
  const add = (title: string, data: object) =>
    Promotion.create({ title: text(title), terms: text("-"), ...dates, ...data });
  await add("mall", { type: "mall" });
  await add("open store", { type: "store", storeId: open!._id });
  await add("closed store", { type: "store", storeId: closed!._id });
  await add("switched off", { type: "mall", isActive: false });
});
afterAll(async () => stop());

async function titles(now: string, storeId?: Types.ObjectId) {
  const found = await findActivePromotions({ now: new Date(now), storeId });
  return found.map((promotion) => promotion.title.uz).sort();
}

describe("active promotions", () => {
  it("are visible until the last millisecond of the last Tashkent day", async () => {
    expect(await titles("2026-12-27T18:59:59.999Z")).toEqual(["mall", "open store"]);
    expect(await titles("2026-12-27T19:00:00.000Z")).toEqual([]);
  });

  it("appear exactly when the first Tashkent day starts", async () => {
    expect(await titles("2026-12-19T18:59:59.999Z")).toEqual([]);
    expect(await titles("2026-12-19T19:00:00.000Z")).toEqual(["mall", "open store"]);
  });

  it("can be limited to one store and carry its name", async () => {
    expect(await titles("2026-12-25T00:00:00Z", openStore)).toEqual(["open store"]);
    const [promotion] = await findActivePromotions({ now: new Date("2026-12-25T00:00:00Z"), storeId: openStore });
    expect(promotion?.storeId?.name.uz).toBe("Open");
  });
});
