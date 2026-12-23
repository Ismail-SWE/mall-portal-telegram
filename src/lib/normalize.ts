// Every apostrophe people type in Uzbek words: ' ` and U+02BB, U+02BC, U+2018, U+2019.
const APOSTROPHES = /['`\u02BB\u02BC\u2018\u2019]/g;

const TURKIC: Record<string, string> = { ş: "sh", ç: "ch", ğ: "g", ö: "o", õ: "o" };

const CYRILLIC: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", ғ: "g", д: "d", ё: "yo", ж: "j", з: "z", и: "i", й: "y",
  к: "k", қ: "q", л: "l", м: "m", н: "n", о: "o", ў: "o", п: "p", р: "r", с: "s", т: "t",
  у: "u", ф: "f", х: "x", ҳ: "h", ч: "ch", ш: "sh", щ: "sh", ъ: "", ы: "i", ь: "", э: "e",
  ю: "yu", я: "ya",
};

// The same text with one spelling for letters and apostrophes. The alphabet stays as written.
export function simplify(text: string): string {
  return text.normalize("NFC").toLowerCase().replace(APOSTROPHES, "'");
}

// One Latin form for every alphabet. The order matters: ş must become "sh" before accents are removed.
export function normalize(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[şçğöõ]/g, (letter) => TURKIC[letter]!)
    // "е" and "ц" depend on the letter before them, so they go before the other Cyrillic letters.
    .replace(/(?<![\p{L}\p{N}])е|(?<=[аеёиоуўыэюя])е/gu, "ye")
    .replace(/(?<=[аеёиоуўыэюя]|ye)ц/gu, "ts")
    .replace(/е/g, "e")
    .replace(/ц/g, "s")
    .replace(/[а-яёўқғҳ]/g, (letter) => CYRILLIC[letter] ?? letter)
    .replace(APOSTROPHES, "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .normalize("NFC");
}
