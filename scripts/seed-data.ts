// Demo content for "Mohir Mall". All brands and numbers are invented.
export const categories = [
  { slug: "men", order: 1, name: { uz: "Erkaklar kiyimi", ru: "Мужская одежда" } },
  { slug: "women", order: 2, name: { uz: "Ayollar kiyimi", ru: "Женская одежда" } },
  { slug: "kids", order: 3, name: { uz: "Bolalar kiyimi", ru: "Детская одежда" } },
  { slug: "shoes", order: 4, name: { uz: "Oyoq kiyim", ru: "Обувь" } },
  { slug: "cosmetics", order: 5, name: { uz: "Kosmetika", ru: "Косметика" } },
];

// Zone IDs never change: the SVG map in Stage 3 uses exactly these.
export const floors = [1, 2].map((number) => ({
  number,
  name: { uz: `${number}-qavat`, ru: `${number} этаж` },
  svgKey: `floor-${number}`,
  zones: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ zoneId: `z-${number}-0${n}`, label: `${number}0${n}` })),
}));

// [slug, name uz, name ru, category, floor, zone, description uz, description ru, keywords]
export const stores = [
  ["sarbon", "Sarbon", "Сарбон", "men", 1, 1, "Erkaklar uchun kostyum va ko'ylaklar", "Мужские костюмы и рубашки", ["kostyum", "ko'ylak"]],
  ["nafis", "Nafis", "Нафис", "women", 1, 2, "Ayollar liboslari va sharflar", "Женские платья и шарфы", ["libos", "sharf"]],
  ["bolajon", "Bolajon", "Болажон", "kids", 1, 3, "Bolalar uchun kundalik kiyim", "Повседневная одежда для детей", ["bolalar", "kurtka"]],
  ["qadam", "Qadam", "Кадам", "shoes", 1, 4, "Krossovka va tuflilar", "Кроссовки и туфли", ["krossovka", "tufli"]],
  ["gulbahor", "Gulbahor", "Гулбахор", "cosmetics", 1, 5, "Parfyumeriya va teri parvarishi", "Парфюмерия и уход за кожей", ["atir", "krem"]],
  ["nur", "Nur", "Нур", "cosmetics", 1, 6, "Dekorativ kosmetika", "Декоративная косметика", ["pomada", "tush"]],
  ["bekzoda", "Bekzoda", "Бекзода", "women", 2, 1, "Milliy va zamonaviy ayollar kiyimi", "Национальная и современная женская одежда", ["atlas", "ro'mol"]],
  ["polvon", "Polvon", "Полвон", "men", 2, 2, "Sport va kundalik erkaklar kiyimi", "Спортивная и повседневная мужская одежда", ["sport", "futbolka"]],
  ["kamalak", "Kamalak", "Камалак", "kids", 2, 3, "Chaqaloqlar va bolalar kiyimi", "Одежда для малышей и детей", ["chaqaloq", "kombinezon"]],
  ["yurgin", "Yurgin", "Юргин", "shoes", 2, 4, "Butun oila uchun oyoq kiyim", "Обувь для всей семьи", ["etik", "shippak"]],
  ["nuron", "Nuron", "Нурон", "men", 2, 5, "Erkaklar aksessuarlari", "Мужские аксессуары", ["kamar", "galstuk"]],
  ["zilola", "Zilola", "Зилола", "cosmetics", 2, 6, "Tabiiy kosmetika", "Натуральная косметика", ["sovun", "shampun"]],
] as const;
