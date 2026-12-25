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

const twoDigits = (n: number) => String(n).padStart(2, "0");
export const zoneId = (floor: number, n: number) => `z-${floor}-${twoDigits(n)}`;

// Zone IDs never change: the SVG map in Stage 3 uses exactly these. 7 and 14 are free on both floors.
export const floors = [1, 2].map((number) => ({
  number,
  name: { uz: `${number}-qavat`, ru: `${number} этаж` },
  svgKey: `floor-${number}`,
  zones: Array.from({ length: 14 }, (_, index) => ({ zoneId: zoneId(number, index + 1), label: `${number}${twoDigits(index + 1)}` })),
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
  ["hugo-boss", "Hugo Boss", "men", 2, 8, "Erkaklar uchun ish va bayram kostyumlari", "Мужские костюмы для работы и праздников", ["хуго босс", "хьюго босс", "boss", "босс", "kostyum", "pidjak", "костюм", "пиджак"]],
  ["prada", "Prada", "women", 1, 8, "Charm sumkalar va ayollar aksessuarlari", "Кожаные сумки и женские аксессуары", ["прада", "sumka", "charm", "сумка", "кожа"]],
  ["pandora", "Pandora", "women", 2, 9, "Bilaguzuk, uzuk va boshqa taqinchoqlar", "Браслеты, кольца и другие украшения", ["пандора", "taqinchoq", "bilaguzuk", "uzuk", "украшения", "браслет", "кольцо"]],
  ["lego", "LEGO", "kids", 1, 9, "Bolalar uchun konstruktorlar va o'yinchoqlar", "Конструкторы и игрушки для детей", ["лего", "konstruktor", "o'yinchoq", "конструктор", "игрушки"]],
  ["chicco", "Chicco", "kids", 1, 10, "Chaqaloqlar uchun poyabzal, kiyim va o'yinchoqlar", "Обувь, одежда и игрушки для малышей", ["чикко", "кикко", "chaqaloq", "poyabzal", "малыш", "пинетки"]],
  ["carters", "Carter's", "kids", 2, 10, "Bolalar uchun yumshoq kundalik kiyim", "Мягкая повседневная одежда для детей", ["carters", "картерс", "bolalar", "bodi", "pijama", "боди", "пижама"]],
  ["ecco", "Ecco", "shoes", 1, 11, "Qulay charm botinka va tuflilar", "Удобные кожаные ботинки и туфли", ["экко", "botinka", "tufli", "ботинки", "туфли"]],
  ["timberland", "Timberland", "shoes", 2, 11, "Qish va sayr uchun mustahkam botinkalar", "Прочные ботинки для зимы и прогулок", ["тимберленд", "тимберланд", "botinka", "qish", "ботинки", "зима"]],
  ["geox", "Geox", "shoes", 1, 12, "Kundalik loferlar va yengil poyabzal", "Лоферы и лёгкая обувь на каждый день", ["геокс", "джеокс", "lofer", "poyabzal", "лоферы", "обувь"]],
  ["loccitane", "L'Occitane", "cosmetics", 1, 13, "Lavandali sovun, krem va xushbo'y mahsulotlar", "Мыло с лавандой, кремы и ароматы", ["loccitane", "локситан", "л'окситан", "sovun", "lavanda", "krem", "мыло", "лаванда"]],
  ["yves-rocher", "Yves Rocher", "cosmetics", 2, 12, "O'simliklar asosidagi teri parvarishi", "Уход за кожей на основе растений", ["ив роше", "iv roshe", "krem", "parvarish", "крем", "уход"]],
  ["godiva", "Godiva", "sweets", 2, 13, "Shokoladli konfetlar va sovg'a to'plamlari", "Шоколадные конфеты и подарочные наборы", ["годива", "shokolad", "konfet", "sovg'a", "шоколад", "конфеты"]],
] as const;

// The developer gave this number for the mall and for every demo store.
export const PHONE = "+998555000507";

// One record. The mall itself is invented, and its text says so.
export const mallSettings = {
  name: { uz: "Mohir Mall", ru: "Mohir Mall" },
  about: {
    uz: "Mohir Mall — o'quv loyihasi uchun o'ylab topilgan savdo markazi: 2 qavat, 24 do'kon, kiyim, oyoq kiyim, kosmetika va shirinliklar. Brendlar namuna uchun: ular bu loyihaga aloqador emas.",
    ru: "Mohir Mall — вымышленный торговый центр для учебного проекта: 2 этажа, 24 магазина, одежда, обувь, косметика и сладости. Бренды показаны для примера и не связаны с этим проектом.",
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
  {
    id: "de3000000000000000000007", store: null, firstDay: -2, lastDay: 27, image: "promo-evening",
    title: { uz: "Juma oqshomi", ru: "Вечер пятницы" },
    terms: { uz: "Juma kuni 18:00 dan keyin 200 000 so'mlik xaridga issiq ichimlik sovg'a", ru: "По пятницам после 18:00 горячий напиток в подарок при покупке от 200 000 сумов" },
  },
  {
    id: "de3000000000000000000008", store: null, firstDay: -1, lastDay: 22, image: "promo-sweets", discountPercent: 10,
    title: { uz: "Shirinliklar mavsumi", ru: "Сезон сладостей" },
    terms: { uz: "2-qavatdagi barcha kafe va qandolat do'konlarida 10% chegirma", ru: "Скидка 10% во всех кафе и кондитерских на 2 этаже" },
  },
  {
    id: "de3000000000000000000009", store: "starbucks", firstDay: -1, lastDay: 21, image: "promo-coffee",
    title: { uz: "Ikkinchi qahva sovg'a", ru: "Второй кофе в подарок" },
    terms: { uz: "Har kuni 10:00 dan 12:00 gacha amal qiladi", ru: "Действует каждый день с 10:00 до 12:00" },
  },
  {
    id: "de300000000000000000000a", store: "lego", firstDay: -2, lastDay: 26, image: "promo-lego", discountPercent: 15,
    title: { uz: "Konstruktorlarga 15% chegirma", ru: "Скидка 15% на конструкторы" },
    terms: { uz: "Katta to'plamlar uchun amal qiladi", ru: "Действует на большие наборы" },
  },
];
