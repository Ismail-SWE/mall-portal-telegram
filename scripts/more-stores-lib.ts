import mongoose from "mongoose";
import { Category, Floor, MallSettings, Store } from "../src/models/index.js";
import { floors, mallSettings, stores } from "./seed-data.js";
import { storeRecord } from "./seed-lib.js";

const OLD_ABOUT = mallSettings.about.uz.replace("24 do'kon", "12 do'kon");
// Zones 1 to 7 and their stores are already in the database.
const OLD_ZONES = 7;

// Adds zones 8 to 14 of both floors and the 12 stores in them, and returns how many records it added or changed.
// The database must be connected. Existing zones and stores are not touched, everything is saved together or not at all,
// and a second run changes nothing. If a new zone is already taken by another store, the unique index stops the whole update.
export async function addMoreStores(): Promise<number> {
  let changed = 0;
  await mongoose.connection.transaction(async (session) => {
    // The transaction may run this function again, so the count starts here.
    changed = 0;
    const now = new Date();
    for (const { number, zones } of floors) {
      for (const zone of zones) {
        const result = await Floor.updateOne({ number, "zones.zoneId": { $ne: zone.zoneId } }, { $push: { zones: zone } }, { session });
        changed += result.modifiedCount;
      }
    }
    for (const row of stores) {
      const [slug, , categorySlug, floorNumber, zone] = row;
      if (zone <= OLD_ZONES) continue;
      const category = await Category.findOne({ slug: categorySlug }).session(session).orFail();
      const floor = await Floor.findOne({ number: floorNumber }).session(session).orFail();
      const result = await Store.updateOne(
        { slug },
        { $setOnInsert: { ...storeRecord(row, category._id, floor._id), createdAt: now, updatedAt: now } },
        { upsert: true, session, timestamps: false, runValidators: true },
      );
      changed += result.upsertedCount;
    }
    // A text that somebody edited is left alone.
    const mall = await MallSettings.updateOne({ "about.uz": OLD_ABOUT }, { $set: { about: mallSettings.about } }, { session });
    changed += mall.modifiedCount;
  });
  return changed;
}
