# Dizayn

- `before/`: dizayndan oldingi ko'rinish (telefon, 360 px, 2026-12-23).
- `2026-12-23/`: bosh sahifa va katalog, keyin do'kon, Aksiyalar va Biz haqimizda sahifalari (telefon 360 px va kompyuter, o'zbekcha va ruscha).
- [CREDITS.md](CREDITS.md): rasmlar va shrift manbasi, litsenziyasi.

## Uslub

- Ranglar: iliq oq fon, to'q matn, asosiy rang to'q zumrad (`#0f5c4a`). Qizil faqat chegirma belgisida. Hammasi `public/css/main.css` boshidagi o'zgaruvchilarda.
- Shrift: Manrope, bitta fayl (31 KB), o'z serverimizdan. Unda `ʻ` va o'zbek kirilining `қ ғ ҳ` harflari yo'q: ular qurilmaning o'z shriftida chiqadi. Sayt matnlarida bu harflar ishlatilmaydi.
- 3D rasmlar: `public/img/3d/` (bino 1280×842, do'konlar 640×480, foni shaffof). Oddiy WebP fayllar, qo'shimcha skript kerak emas.
- Ikonkalar: bitta `public/img/icons.svg` fayli, kutubxonasiz.

## Lighthouse (mobil), oldin va keyin

Lokal server, uchta o'lchovning o'rtasi. Jonli saytda natija boshqacha bo'ladi: u yerda tarmoq ham qatnashadi. Maqsad: Performance 80 dan yuqori.

| Sahifa | Performance | Accessibility | Best Practices | SEO | LCP | Hajm |
|---|---|---|---|---|---|---|
| Bosh sahifa, oldin | 100 | 100 | 96 | 100 | 0,9 s | 15 KiB |
| Bosh sahifa, keyin (3D bino) | 99 | 100 | 100 | 100 | 1,7 s | 201 KiB |
| Katalog, oldin | 100 | 100 | 96 | 100 | 0,9 s | 21 KiB |
| Katalog, keyin (3D rasmlar) | 100 | 100 | 100 | 100 | 1,5 s | 371 KiB |
| Do'kon (Nafis), keyin (3D rasm) | 100 | 100 | 100 | 100 | 1,3 s | 103 KiB |
| Aksiyalar, keyin | 100 | 100 | 100 | 100 | 1,4 s | 130 KiB |
| Biz haqimizda, keyin | 100 | 100 | 100 | 100 | 1,6 s | 126 KiB |

Bosh sahifaning uchta o'lchovi 84, 99 va 100 chiqdi (o'rtasi 99). Hajm rasmlar va shrift hisobiga oshdi. Best Practices'dagi oldingi xato favicon yo'qligi edi.
