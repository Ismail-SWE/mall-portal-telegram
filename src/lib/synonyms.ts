import { normalize } from "./normalize.js";

// Other words for things that the stores already name in their keywords or categories. On the left: what they write; then what people type.
// A synonym only leads to a word: if no open store has that word, nothing is found. So a new line here never invents a product.
const GROUPS: Record<string, string[]> = {
  krossovka: ["kedi", "keda", "кеды", "кеда", "snikers", "sneaker", "sneakers", "кросы", "кроссы"],
  botinka: ["etik", "этик", "сапоги", "сапог", "boots"],
  poyabzal: ["oyoq kiyimi", "shoes", "footwear"],
  sumka: ["сумочка", "sumkacha", "bag", "handbag", "клатч", "klatch"],
  atir: ["parfyum", "парфюм", "парфюмерия", "parfyumeriya", "parfum", "perfume", "туалетная вода"],
  kosmetika: ["makiyaj", "макияж", "makeup", "cosmetics", "pardoz"],
  taqinchoq: ["zargarlik", "bijuteriya", "бижутерия", "ювелирные", "jewelry", "jewellery"],
  uzuk: ["ring"],
  qahva: ["кофейня", "kofeynya", "coffee", "kapuchino", "капучино"],
  shokolad: ["chocolate"],
  shirinliklar: ["сладкое", "конфетки", "sweets"],
  tort: ["cake", "пирог", "pirog"],
  // No "toy": without its apostrophe it is to'y, a wedding.
  "o'yinchoq": ["игрушка", "toys"],
  soat: ["часы", "chasi", "watch"],
  hamyon: ["кошелек", "кошелёк", "koshelek", "wallet"],
  kamar: ["belt", "пояс"],
  kostyum: ["suit"],
  palto: ["coat"],
  futbolka: ["mayka", "майка", "t-shirt", "tshirt"],
  "bolalar kiyimi": ["kids", "детям"],
};

export const SYNONYMS: ReadonlyMap<string, string> = new Map(
  Object.entries(GROUPS).flatMap(([word, others]) => others.map((other) => [normalize(other), word] as const)),
);
