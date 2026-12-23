import { MallSettings, Store } from "../src/models/index.js";
import { mallSettings, PHONE } from "./seed-data.js";

// The invented numbers and address of the first seed.
const OLD_PHONE = /^\+9989000000\d\d$/;
const OLD_ADDRESS = "Toshkent, Namuna ko'chasi, 1 (demo manzil)";

// Gives already seeded records the current phone and address and returns how many changes it made. The database must be connected.
// A phone or address that somebody edited is left alone, so a second run changes nothing.
export async function updateContacts(): Promise<number> {
  const stores = await Store.updateMany({ phone: OLD_PHONE }, { $set: { phone: PHONE } });
  const phone = await MallSettings.updateOne({ phone: OLD_PHONE }, { $set: { phone: PHONE } });
  const address = await MallSettings.updateOne({ "address.uz": OLD_ADDRESS }, { $set: { address: mallSettings.address } });
  return stores.modifiedCount + phone.modifiedCount + address.modifiedCount;
}
