import { MallSettings, Promotion, Store } from "../src/models/index.js";
import { promotions, stores } from "./seed-data.js";

// The simple drawings that the first versions of the seed used.
const OLD_PICTURE = /^\/img\/demo\/\w+\.svg$/;
// The mall and the stores also had photos before their current pictures.
const OLD_PHOTO = /^\/img\/(demo\/\w+\.svg|photos\/\w+\.webp)$/;

// Gives already seeded demo records their picture (and promotions their discount badge) and returns how many it changed. The database must be connected.
// A record with any other picture is left alone, so a second run changes nothing.
export async function updatePictures(): Promise<number> {
  let changed = 0;
  for (const [slug] of stores) {
    const result = await Store.updateOne({ slug, imageUrl: OLD_PHOTO }, { $set: { imageUrl: `/img/stores/${slug}.webp` } });
    changed += result.modifiedCount;
  }
  for (const { id, image, discountPercent, title } of promotions) {
    // The percentage goes first: afterwards the record no longer has the old drawing. An edited title may promise another one.
    if (discountPercent) {
      await Promotion.updateOne({ _id: id, imageUrl: OLD_PICTURE, "title.uz": title.uz }, { $set: { discountPercent } });
    }
    const result = await Promotion.updateOne({ _id: id, imageUrl: OLD_PICTURE }, { $set: { imageUrl: `/img/photos/${image}.webp` } });
    changed += result.modifiedCount;
  }
  const mall = await MallSettings.updateOne({ heroImageUrl: OLD_PHOTO }, { $set: { heroImageUrl: "/img/3d/mall.webp" } });
  return changed + mall.modifiedCount;
}
