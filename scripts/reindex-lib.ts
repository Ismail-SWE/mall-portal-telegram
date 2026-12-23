import { Store } from "../src/models/index.js";
import { searchFields } from "../src/services/searchFields.js";

// Rebuilds the search fields of every store and returns how many were outdated. The database must be connected.
export async function reindexStores(): Promise<number> {
  let changed = 0;
  for (const store of await Store.find().select("name keywords searchText searchKey").lean()) {
    const fields = searchFields(store);
    if (fields.searchText === store.searchText && fields.searchKey === store.searchKey) continue;
    // The content did not change, so updatedAt stays as it is.
    await Store.updateOne({ _id: store._id }, { $set: fields }, { timestamps: false });
    changed += 1;
  }
  return changed;
}
