# Dizayn

- `before/`: dizayndan oldingi ko'rinish (telefon, 360 px, 2026-12-23).
- `2026-12-23/`: bosh sahifa va katalog, keyin do'kon, Aksiyalar va Biz haqimizda sahifalari (telefon 360 px va kompyuter, o'zbekcha va ruscha).
- `2026-12-26/`: hozirgi ko'rinish, jonli saytdan (telefon 360 px va kompyuter, o'zbekcha va ruscha), xarita va qo'llanma bilan.
- [CREDITS.md](CREDITS.md): rasmlar va shrift manbasi, litsenziyasi.

## Uslub

- Ranglar: iliq oq fon, to'q matn, asosiy rang to'q zumrad (`#0f5c4a`). Qizil faqat chegirma belgisida. Hammasi `public/css/main.css` boshidagi o'zgaruvchilarda.
- Sarlavha va do'kon nomlari: Cormorant (650 qalinlik), lotin 16 KB va kirill 11 KB, o'z serverimizdan. `ş` va `ğ` yo'q. Do'kon nomi to'q zumrad, kategoriya va qavat yong'oq rangida (`#7a4f2e`), kichik oraliqli bosh harflar.
- Logotip: `public/img/logo.svg`, ikki ingichka ark va tagida jez rangli chiziq (`#b8904f`). Brauzer tabi uchun chiziqlari qalinroq nusxa: `public/favicon.svg`. Yonida "Mohir Mall" (Cormorant, zumrad), tagida "Savdo markazi" / "Торговый центр" (Manrope, 8 px, `#9a623c`).
- Yuqori menyu (640 px dan): Cormorant 19 px, o'rtada; joriy sahifa zumrad rangda va tagida jez rangli kichik ark. 640–768 px oralig'ida "Asosiy" bandi yashirin.
- Bosh sahifa sarlavhasi: ikki ark (`#d9b878`), "MOHIR MALL" (Cormorant, `#fbf8f1`). "Savdo markazi" ko'rinmaydi, lekin h1 ichida bor. O'lchami ustun kengligiga qarab o'zgaradi (`cqi`). Qor qalpog'i 0.2.7 da olib tashlangan.
- Asosiy matn shrifti: Manrope, bitta fayl (31 KB), o'z serverimizdan. Unda `ʻ` va o'zbek kirilining `қ ғ ҳ` harflari yo'q: ular qurilmaning o'z shriftida chiqadi. Sayt matnlarida bu harflar ishlatilmaydi.
- Do'kon rasmlari: `public/img/stores/` (800×600), bir xil uslub: iliq krem va yog'och ranglar, saytning zumrad rangi, travertin, tabiiy yorug'lik, logosiz.
- 3D rasm: `public/img/3d/mall.webp` (bino, 1280×842). Oddiy WebP fayllar, qo'shimcha skript kerak emas.
- Ikonkalar: bitta `public/img/icons.svg` fayli, kutubxonasiz.

## Harakat

- Hover, bosish va kattalashish: faqat CSS (`translate`, `scale`).
- Bo'limlar va kartochkalarning paydo bo'lishi: GSAP (`public/js/motion.js`), faqat bosh sahifa va katalogda.
- Karusel (`public/js/carousel.js`): surishni brauzerning o'zi bajaradi. 2 soniyada bitta kartochkaga yuradi; ustiga borilganda, barmoq tekkanda, Tab bilan yurilganda va ekrandan chiqqanda to'xtaydi. Bir vaqtda bitta qator yuradi.
- Qor (`public/js/snow.js`): hamma sahifada yog'adi, bosishga xalaqit bermaydi. Uchqun 8–17 piksel, kompyuterda 80 tagacha, telefonda 26 taga yaqin (14–27 piksellik kattaroq uchqunlar dasturchiga yoqmadi). Qishdan keyin `src/app.ts` dagi `SNOW` ni `false` qiling.
- Pauza tugmasi (har sahifaning tepasida) hamma harakatni to'xtatadi va tab yopilguncha eslab qoladi.
- Telefonda "harakatni kamaytirish" yoqilgan bo'lsa, kuchsiz telefonda va trafik tejash rejimida hech narsa o'zi yurmaydi. Skriptsiz ham sahifa to'liq ko'rinadi.
- Bosh sahifa videosi (`public/video/mall.mp4`, 12,4 soniya, 2,1 MB, ovozsiz: avval bino, keyin savdo markazi ichi): sahifa yuklanib bo'lgach olinadi va o'sha rasm ustida silliq ochiladi (`public/js/hero.js`). Juda sekin tarmoqda (2G), trafik tejashda va kuchsiz telefonda yuklanmaydi, rasm qoladi. Brauzer videoni o'zi boshlashga ruxsat bermasa (masalan, Low Power Mode), o'rniga shu videodan olingan harakatli rasm chiqadi (`public/video/mall.webp`, 560 px, sekundiga 10 kadr, 1,9 MB), birinchi teginishda esa video boshlanadi. Video almashsa, bu rasm ham qayta tayyorlanadi.

## Lighthouse (mobil), oldin va keyin

Lokal server, uchta o'lchovning o'rtasi. Jonli saytda natija boshqacha bo'ladi: u yerda tarmoq ham qatnashadi. Maqsad: Performance 80 dan yuqori.

| Sahifa | Performance | Accessibility | Best Practices | SEO | LCP | Hajm |
|---|---|---|---|---|---|---|
| Bosh sahifa, oldin | 100 | 100 | 96 | 100 | 0,9 s | 15 KiB |
| Bosh sahifa, keyin (3D bino) | 99 | 100 | 100 | 100 | 1,7 s | 201 KiB |
| Bosh sahifa, harakat bilan | 98 | 100 | 100 | 100 | 2,3 s | 544 KiB |
| Bosh sahifa, video bilan | 98 | 100 | 100 | 100 | 2,3 s | 1792 KiB |
| Bosh sahifa, uzaytirilgan video bilan (2026-12-24) | 98 | 100 | 100 | 100 | 2,3 s | 2601 KiB |
| Katalog, oldin | 100 | 100 | 96 | 100 | 0,9 s | 21 KiB |
| Katalog, keyin (vitrinalar) | 100 | 100 | 100 | 100 | 1,5 s | 448 KiB |
| Katalog, harakat bilan | 98 | 100 | 100 | 100 | 2,2 s | 528 KiB |
| Katalog, yangi do'kon rasmlari bilan (2026-12-24) | 95 | 100 | 100 | 100 | 2,8 s | 710 KiB |
| Katalog, qor va Cormorant shrifti bilan (2026-12-24) | 95 | 96 | 100 | 100 | 2,8 s | 732 KiB |
| Do'kon (Nafis), keyin (vitrina) | 100 | 100 | 100 | 100 | 1,3 s | 110 KiB |
| Aksiyalar, keyin | 100 | 100 | 100 | 100 | 1,4 s | 130 KiB |
| Biz haqimizda, keyin | 100 | 100 | 100 | 100 | 1,6 s | 126 KiB |

Bosh sahifaning uchta o'lchovi 84, 99 va 100 chiqdi (o'rtasi 99). Hajm rasmlar va shrift hisobiga oshdi. "Harakat bilan" qatorlarida lokal server fayllarni siqmaydi: GSAP 72 KB hisoblangan, siqilganda 28 KB. Bosh sahifadagi qolgan o'sish karuseldagi 8 ta vitrina rasmidan. Best Practices'dagi oldingi xato favicon yo'qligi edi.

**Jonli sayt, 0.5.0 (2026-12-26, bittadan o'lchov):**

| Sahifa | Performance | Accessibility | Best Practices | SEO | LCP | Hajm |
|---|---|---|---|---|---|---|
| Bosh sahifa | 100 | 97 | 100 | 100 | 1,3 s | 1847 KiB |
| Katalog | 99 | 100 | 100 | 100 | 2,0 s | 1396 KiB |
| Xarita | 100 | 100 | 100 | 100 | 1,0 s | 132 KiB |
| Do'kon (Nike) | 100 | 100 | 100 | 100 | 1,4 s | 159 KiB |
| Aksiyalar | 100 | 100 | 100 | 100 | 1,3 s | 289 KiB |

Bosh sahifadagi 97: o'lchov ekranida ikkita kategoriya pastki menyu ortida qolgan, sahifa surilsa ochiladi.

Oxirgi katalog o'lchovidagi Accessibility 96: o'lchov ekranida ikkinchi qatordagi do'kon nomlari pastki menyu ortida qolgan ("target-size"). Sahifa surilsa ular ochiladi, kartochkaning o'zi esa to'liq bosiladi.
