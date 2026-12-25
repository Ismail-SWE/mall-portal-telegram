// The ready pictures an admin can choose from. The live server cannot list its folders, so the names stand here;
// tests/unit/pictures.test.ts compares them with the files in public/img/.
const STORES = [
  "adidas",
  "blackberry",
  "carters",
  "chanel",
  "chicco",
  "dior",
  "ecco",
  "geox",
  "godiva",
  "gucci",
  "hugo-boss",
  "lego",
  "loccitane",
  "max-mara",
  "mothercare",
  "nike",
  "pandora",
  "prada",
  "saber",
  "safia",
  "starbucks",
  "timberland",
  "tom-ford",
  "yves-rocher",
];
const PROMOTIONS = [
  "promo-autumn",
  "promo-coffee",
  "promo-cosmetics",
  "promo-evening",
  "promo-family",
  "promo-gift",
  "promo-scarf",
  "promo-shoes",
  "promo-sweets",
];

export const PICTURES = [
  ...PROMOTIONS.map((name) => `/img/photos/${name}.webp`),
  ...STORES.map((name) => `/img/stores/${name}.webp`),
];
