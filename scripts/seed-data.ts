// Demo content for "Mohir Mall". The brand names are real and only an example: these shops are not in a real mall.
// The descriptions and promotions are invented.
export const categories = [
  { slug: "men", order: 1, name: { uz: "Erkaklar kiyimi", ru: "Мужская одежда" } },
  { slug: "women", order: 2, name: { uz: "Ayollar kiyimi", ru: "Женская одежда" } },
  { slug: "kids", order: 3, name: { uz: "Bolalar kiyimi", ru: "Детская одежда" } },
  { slug: "shoes", order: 4, name: { uz: "Oyoq kiyim", ru: "Обувь" } },
  { slug: "cosmetics", order: 5, name: { uz: "Kosmetika", ru: "Косметика" } },
  { slug: "sweets", order: 6, name: { uz: "Shirinliklar va kafe", ru: "Сладости и кафе" } },
];

// Zone IDs never change: the SVG map in Stage 3 uses exactly these.
export const floors = [1, 2].map((number) => ({
  number,
  name: { uz: `${number}-qavat`, ru: `${number} этаж` },
  svgKey: `floor-${number}`,
  zones: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ zoneId: `z-${number}-0${n}`, label: `${number}0${n}` })),
}));

// [slug, name, category, floor, zone, description uz, description ru, keywords]
// The keywords hold the Cyrillic spellings of the brand and other ways to write it.
export const stores = [
  ["tom-ford", "Tom Ford", "men", 1, 1, "Erkaklar uchun kostyum, ko'ylak va klassik tuflilar", "Мужские костюмы, рубашки и классические туфли", ["tomford", "том форд", "томфорд", "kostyum", "ko'ylak", "костюм", "рубашка"]],
  ["gucci", "Gucci", "women", 1, 2, "Ayollar liboslari, sharflar va sumkalar", "Женские платья, шарфы и сумки", ["гуччи", "libos", "sharf", "sumka", "платье", "сумка"]],
  ["mothercare", "Mothercare", "kids", 1, 3, "Chaqaloqlar va bolalar uchun kiyim va poyabzal", "Одежда и обувь для малышей и детей", ["мазеркеа", "мазекеа", "bolalar", "chaqaloq", "малыш", "детская обувь"]],
  ["adidas", "Adidas", "shoes", 1, 4, "Har kuni va sport uchun krossovkalar", "Кроссовки на каждый день и для спорта", ["адидас", "krossovka", "sport", "кроссовки"]],
  ["dior", "Dior", "cosmetics", 1, 5, "Parfyumeriya va teri parvarishi", "Парфюмерия и уход за кожей", ["диор", "atir", "krem", "духи", "крем"]],
  ["chanel", "Chanel", "cosmetics", 1, 6, "Dekorativ kosmetika: pomada, pudra va cho'tkalar", "Декоративная косметика: помада, пудра и кисти", ["шанель", "pomada", "tush", "pudra", "помада", "тушь"]],
  ["max-mara", "Max Mara", "women", 2, 1, "Ayollar paltolari va klassik kiyim", "Женские пальто и классическая одежда", ["maxmara", "макс мара", "максмара", "palto", "пальто"]],
  ["nike", "Nike", "men", 2, 2, "Sport va kundalik erkaklar kiyimi", "Спортивная и повседневная мужская одежда", ["найк", "sport", "futbolka", "krossovka", "футболка", "кроссовки"]],
  ["starbucks", "Starbucks", "sweets", 2, 3, "Qahva, latte va sovuq ichimliklar", "Кофе, латте и холодные напитки", ["старбакс", "qahva", "kofe", "latte", "кофе"]],
  ["blackberry", "BlackBerry", "sweets", 2, 4, "Shokolad, pirojnoye va sovg'a qutilari", "Шоколад, пирожные и подарочные наборы", ["блэкберри", "блекберри", "shokolad", "pirojnoye", "qandolat", "desert", "шоколад"]],
  ["saber", "Saber", "men", 2, 5, "Erkaklar aksessuarlari: kamar, galstuk, soat va hamyon", "Мужские аксессуары: ремни, галстуки, часы и кошельки", ["сабер", "kamar", "galstuk", "soat", "hamyon", "ремень", "галстук"]],
  ["safia", "Safia", "sweets", 2, 6, "Yangi non, kruassan va tortlar", "Свежий хлеб, круассаны и торты", ["safiya", "сафия", "tort", "kruassan", "non", "qandolat", "торт", "круассан"]],
] as const;

// The developer gave this number for the mall and for every demo store.
export const PHONE = "+998555000507";

// One record. The mall itself is invented, and its text says so.
export const mallSettings = {
  name: { uz: "Mohir Mall", ru: "Mohir Mall" },
  about: {
    uz: "Mohir Mall — o'quv loyihasi uchun o'ylab topilgan savdo markazi: 2 qavat, 12 do'kon, kiyim, oyoq kiyim, kosmetika va shirinliklar. Brendlar namuna uchun: ular bu loyihaga aloqador emas.",
    ru: "Mohir Mall — вымышленный торговый центр для учебного проекта: 2 этажа, 12 магазинов, одежда, обувь, косметика и сладости. Бренды показаны для примера и не связаны с этим проектом.",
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
    id: "de3000000000000000000003", store: "gucci", firstDay: -3, lastDay: 30, image: "promo-scarf", discountPercent: 20,
    title: { uz: "Sharflarga 20% chegirma", ru: "Скидка 20% на шарфы" },
    terms: { uz: "Barcha qishki sharflar uchun amal qiladi", ru: "Действует на все зимние шарфы" },
  },
  {
    id: "de3000000000000000000004", store: "adidas", firstDay: -2, lastDay: 20, image: "promo-shoes",
    title: { uz: "Ikkinchi juft yarim narxda", ru: "Вторая пара за полцены" },
    terms: { uz: "Chegirma arzonroq juftga beriladi", ru: "Скидка действует на более дешёвую пару" },
  },
  {
    id: "de3000000000000000000005", store: "chanel", firstDay: 25, lastDay: 45, image: "promo-cosmetics", discountPercent: 15,
    title: { uz: "Kosmetikaga 15% chegirma", ru: "Скидка 15% на косметику" },
    terms: { uz: "Dekorativ kosmetika uchun amal qiladi", ru: "Действует на декоративную косметику" },
  },
  {
    id: "de3000000000000000000006", store: null, firstDay: -20, lastDay: -5, image: "promo-autumn",
    title: { uz: "Kuzgi chegirmalar", ru: "Осенние скидки" },
    terms: { uz: "Kuzgi kiyimlarga 30% gacha chegirma", ru: "Скидки до 30% на осеннюю одежду" },
  },
];
