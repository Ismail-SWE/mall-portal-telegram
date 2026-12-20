# 03 — Aniqlashtirishlar: qidiruv yozuvi, aksiyalar, rollar, nom

**Sana:** 2026-12-20 · **Faza:** 1 (Brainstorm)
**Manba:** dasturchining [02-dasturchi-brainstormi.md](02-dasturchi-brainstormi.md) dagi 4 ta savolga javoblari.

## Javoblar

| # | Savol | Dasturchi javobi (so'zma-so'z) | Natija |
|---|---|---|---|
| 1 | O'zbek kirill yozuvida ham qidiruv kerakmi? | "Ha, ham eski o'zbek alifbosida va yangi 2026-yilgi yangi alifboda ham ishlasin" | Qidiruv bir nechta o'zbek yozuvida ishlaydi (talqin pastda) |
| 2 | Umumiy aksiyalar bormi? | "Savdo Markazi uchun Black Friday kabi umumiy aksiyalari, va do'konlar uchun alohida o'z aksiyalari mavjud bo'lishi kerak bo'ladi." | Ikki turdagi aksiya: savdo markazi aksiyasi va do'kon aksiyasi |
| 3 | Admin rollari | "Hozircha MVP uchun bitta Admin roli yetarli ... Kelajakda ... moderator, ijarachi va analitik rollarini alohida qo'shish imkoniyatini hisobga olamiz." | MVP: bitta Admin roli; rollar keyin qo'shiladigan qilib loyihalanadi |
| 4 | Demo savdo markazi nomi | "Mohir Mall" | Nom: **Mohir Mall** |

## Talqinlar va ASSUMPTION lar

- **Qidiruv yozuvlari (ASSUMPTION).** "Eski alifbo" deb **kirill** yozuvi, "yangi alifbo" deb **lotin** yozuvi
  (amaldagi `o'`, `g'`, `sh`, `ch` va islohot loyihasidagi yangi harflar) tushunildi. Ya'ni xaridor
  "кийим", "kiyim" deb yozsa ham bir xil natija chiqadi. Yangi lotin alifbosining 2026-yildagi aniq holati
  va harflari **Research** fazasida rasmiy manbadan tekshiriladi.
- **Interfeys tili** o'zgarmadi: o'zbek (lotin) va rus. Yozuvlarni qo'llab-quvvatlash faqat **qidiruvga** tegishli.
  Interfeysni kirillda ko'rsatish kerak emas (ASSUMPTION).
- **Aksiyalar:** savdo markazi aksiyasi do'konga bog'lanmaydi (masalan, "Black Friday — butun Mohir Mall"),
  do'kon aksiyasi aniq bitta do'konga tegishli. Ikkalasining ham boshlanish va tugash sanasi bor,
  muddati o'tganda avtomatik faol emas bo'ladi.
- **Admin:** bitta rol, lekin huquqlarni tekshirish shunday quriladiki, keyin moderator, ijarachi va
  analitik rollarini qo'shish qayta yozishni talab qilmasin.

## Natija
OPEN_QUESTIONS #11–#14 hal qilindi; qarorlar `docs/decisions.md` da. Faza 1 ning oxirgi hujjati: `docs/PRD.md` v0.1.

> **Yangilanish (brainstorm/04):** 1-javobdagi "eski/yangi alifbo" talqini noto'g'ri edi: faqat kirill/lotin emas, turk-uslubidagi harflar (ş, ç, ğ, ö, õ) ham kiradi. Qidiruv endi "search normalisation" sifatida yozilgan.
