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

// The developer gave this number for the mall and for every demo store.
export const PHONE = "+998555000507";

// One record. The mall itself is invented, and its text says so.
export const mallSettings = {
  name: { uz: "Mohir Mall", ru: "Mohir Mall" },
  about: {
    uz: "Mohir Mall — o'quv loyihasi uchun o'ylab topilgan savdo markazi: 2 qavat, 12 do'kon, kiyim, oyoq kiyim va kosmetika.",
    ru: "Mohir Mall — вымышленный торговый центр для учебного проекта: 2 этажа, 12 магазинов, одежда, обувь и косметика.",
  },
  address: { uz: "Toshkent, Maxtumquli ko'chasi, 112", ru: "Ташкент, улица Махтумкули, 112" },
  workingHours: { uz: "Har kuni 10:00–22:00", ru: "Ежедневно 10:00–22:00" },
  phone: PHONE,
  telegramUrl: "https://t.me/MohirMall_bot",
  heroImageUrl: "/img/3d/mall.webp",
};

type DemoPromotion = {
  id: string;
  store: string | null;
  firstDay: number;
  lastDay: number;
  image: string;
  discountPercent?: number;
  title: { uz: string; ru: string };
  terms: { uz: string; ru: string };
};

// The fixed id is how the seed finds a promotion again, even after its title was edited.
// firstDay and lastDay are counted from the day the seed runs; lastDay is still included.
export const promotions: DemoPromotion[] = [
  {
    id: "de3000000000000000000001", store: null, firstDay: -3, lastDay: 30, image: "promo-gift",
    title: { uz: "Yangi yil bayrami", ru: "Новогодний праздник" },
    terms: { uz: "300 000 so'mdan ortiq xarid uchun sovg'a qadoqlash bepul", ru: "Бесплатная подарочная упаковка при покупке от 300 000 сумов" },
  },
  {
    id: "de3000000000000000000002", store: null, firstDay: -1, lastDay: 24, image: "promo-family",
    title: { uz: "Oilaviy dam olish kunlari", ru: "Семейные выходные" },
    terms: { uz: "Shanba va yakshanba kunlari bolalar uchun bepul mahorat darslari", ru: "Бесплатные мастер-классы для детей по субботам и воскресеньям" },
  },
  {
    id: "de3000000000000000000003", store: "nafis", firstDay: -3, lastDay: 30, image: "promo-scarf", discountPercent: 20,
    title: { uz: "Sharflarga 20% chegirma", ru: "Скидка 20% на шарфы" },
    terms: { uz: "Barcha qishki sharflar uchun amal qiladi", ru: "Действует на все зимние шарфы" },
  },
  {
    id: "de3000000000000000000004", store: "qadam", firstDay: -2, lastDay: 20, image: "promo-shoes",
    title: { uz: "Ikkinchi juft yarim narxda", ru: "Вторая пара за полцены" },
    terms: { uz: "Chegirma arzonroq juftga beriladi", ru: "Скидка действует на более дешёвую пару" },
  },
  {
    id: "de3000000000000000000005", store: "nur", firstDay: 25, lastDay: 45, image: "promo-cosmetics", discountPercent: 15,
    title: { uz: "Kosmetikaga 15% chegirma", ru: "Скидка 15% на косметику" },
    terms: { uz: "Dekorativ kosmetika uchun amal qiladi", ru: "Действует на декоративную косметику" },
  },
  {
    id: "de3000000000000000000006", store: null, firstDay: -20, lastDay: -5, image: "promo-autumn",
    title: { uz: "Kuzgi chegirmalar", ru: "Осенние скидки" },
    terms: { uz: "Kuzgi kiyimlarga 30% gacha chegirma", ru: "Скидки до 30% на осеннюю одежду" },
  },
];
