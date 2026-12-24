import mongoose from "mongoose";
import { Category, MallSettings, Store } from "../src/models/index.js";
import { searchFields } from "../src/services/searchFields.js";
import { categories, mallSettings, stores } from "./seed-data.js";

// The invented store that stood in the place of each brand.
const OLD_SLUGS: Record<string, string> = {
  "tom-ford": "sarbon",
  gucci: "nafis",
  mothercare: "bolajon",
  adidas: "qadam",
  dior: "gulbahor",
  chanel: "nur",
  "max-mara": "bekzoda",
  nike: "polvon",
  starbucks: "kamalak",
  blackberry: "yurgin",
  saber: "nuron",
  safia: "zilola",
};
const OLD_ABOUT = "Mohir Mall — o'quv loyihasi uchun o'ylab topilgan savdo markazi: 2 qavat, 12 do'kon, kiyim, oyoq kiyim va kosmetika.";

// Turns the invented demo stores into the brands and returns how many records it changed. The database must be connected.
// The records keep their id, so their promotions stay with them; phone, hours, place and status are not touched.
// All changes are saved together or not at all, and a second run changes nothing.
export async function updateBrands(): Promise<number> {
  let changed = 0;
  await mongoose.connection.transaction(async (session) => {
    // The transaction may run this function again, so the count starts here.
    changed = 0;
    const now = new Date();
    for (const category of categories) {
      const result = await Category.updateOne({ slug: category.slug }, { $setOnInsert: category }, { upsert: true, session, timestamps: false });
      changed += result.upsertedCount;
    }
    for (const [slug, brand, categorySlug, , , uz, ru, keywords] of stores) {
      // Stores added later never had an invented one in their place.
      if (!OLD_SLUGS[slug]) continue;
      const category = await Category.findOne({ slug: categorySlug }).session(session).orFail();
      const name = { uz: brand, ru: brand };
      // The model never changes a slug (it is the address of the page), so this goes past the model.
      const result = await Store.collection.updateOne(
        { slug: OLD_SLUGS[slug] },
        {
          $set: {
            slug,
            name,
            description: { uz, ru },
            categoryId: category._id,
            keywords: [...keywords],
            imageUrl: `/img/stores/${slug}.webp`,
            ...searchFields({ name, keywords: [...keywords] }),
            updatedAt: now,
          },
        },
        { session },
      );
      changed += result.modifiedCount;
    }
    // A text that somebody edited is left alone.
    const mall = await MallSettings.updateOne({ "about.uz": OLD_ABOUT }, { $set: { about: mallSettings.about } }, { session });
    changed += mall.modifiedCount;
  });
  return changed;
}
