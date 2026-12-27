<h1 align="center">Mohir Mall</h1>

<p align="center"><img src="docs/screenshots/demo-1.3.0.webp" alt="Saytning harakatli ko'rinishi: bosh sahifa, Siz uchun, xarita, aksiyalar va do'konlar" width="830"></p>

<p align="center">
  Savdo markazi uchun veb-portal, interaktiv qavat xaritasi, admin panel, Telegram bot va Mini App: xaridor kerakli do'konni 2–3 bosishda topadi.<br>
  <sub>Version 1.8.1 · web + Telegram · Express 5, TypeScript, Handlebars, MongoDB, grammY</sub>
</p>

<p align="center"><b>Holat:</b> 1.8.1 jonli: do'konlar katalogi, qidiruv, aksiyalar, interaktiv qavat xaritasi, Shopping Journey, shaxsiy tavsiyalar va Telegram bot, o'zbek va rus tilida; admin panel · <a href="#2-qism-dasturchilar-uchun">Dasturchilar uchun</a></p>

<p align="center">
  <a href="https://mall-portal-telegram.vercel.app/uz"><b>Jonli demo</b></a> · <a href="https://youtu.be/tiI2n_Dwbv8"><b>▶ Demo video (60 soniya)</b></a> · Telegram: <a href="https://t.me/MohirMall_bot">@MohirMall_bot</a> (<code>/start</code>)
</p>

> Bu README loyihaning **hozirgi** holatini aytadi. Yakuniy sinov natijalari va dalillari: [PRD 9.2](docs/PRD.md).

---

# 1-qism: mahsulot

## Kerakli do'konni topish qiyin

Toshkentdagi yirik savdo markaziga kelgan odam qaysi do'kon nima sotishini, qaysi qavatda ekanini va hozir qanday aksiya
borligini bilmaydi. Ma'lumot ijtimoiy tarmoqlar, Telegram kanallar va joyidagi stendlarga tarqalib ketgan; ba'zi yirik savdo
markazlarida rasmiy katalog va xarita umuman yo'q (`docs/RESEARCH.md`, 1-bo'lim).

Mohir Mall (demo savdo markazi) shu muammoni bitta joyda hal qiladi: do'konlar katalogi, yozuvdan mustaqil qidiruv,
to'g'ri qavatda ochiladigan xarita va aksiyalar. Xuddi shu ma'lumot saytda, Telegram botda va Mini App'da bir xil ko'rinadi,
ma'muriyat esa hammasini bitta admin paneldan boshqaradi.

## Qanday yozsangiz ham topadi

"do'kon", "dokon", "дўкон" yoki yangi alifbodagi "dökon", "sharf" yoki "şarf": qidiruv hammasini bir xil tushunadi va
aynan mos natijani birinchi qo'yadi. 2027-yil aprelidan eski lotin, yangi lotin (Ş, Ç, Ö, Ğ) va kirill yozuvlari birga
ishlatiladi, shuning uchun bu qulaylik emas, zarurat.

<p align="center">
  <img src="docs/screenshots/stores-0.2.5.webp" alt="Telefonda do'konlar katalogi va filtrlar" width="240">&nbsp;&nbsp;&nbsp;&nbsp;<img src="docs/screenshots/carousel-0.2.5.webp" alt="Telefonda do'konlar karuseli" width="240">
</p>

Imlo xatosi ham to'siq emas: "krasovka" yozilsa, krossovka sotadigan do'konlar chiqadi, "nkie" yozilsa, "Balki siz Nike demoqchidirsiz?" deb so'raladi.
Sinonimlar ("sneakers", "кеды") ham tushuniladi. Bosh sahifada yozayotgandayoq do'konlar taklif qilinadi. Qidirilgan matn saqlanmaydi.

<p align="center"><img src="docs/screenshots/smart-search-1.8.0.webp" alt="Telefonda: tuzatilgan so'z bo'yicha natijalar, aniqlashtiruvchi savol va bosh sahifadagi takliflar" width="720"></p>

Bu yordam `SMART_SEARCH=on` sozlamasi bilan yoqiladi: [docs/DEPLOY.md](docs/DEPLOY.md).

## Do'konni tanlang, xarita to'g'ri qavatni ochadi

Katalogda do'kon tanlanganda xaritada uning qavati ochiladi, joyi belgilanadi va unga boradigan yo'l chiziladi. Yo'lni ikki
kirishdan biridan boshlash, xaritani telefonda kattalashtirish va qavatlarni almashtirish mumkin. Bankomat, hojatxona va
boshqa xonalarni ham bosib topsa bo'ladi. Reja demo uchun o'ylab topilgan.

<p align="center">
  <img src="docs/screenshots/map-1.3.0.webp" alt="Qavat xaritasi: tanlangan do'kon, unga boradigan yo'l va do'kon ma'lumoti" width="73%">&nbsp;&nbsp;&nbsp;&nbsp;<img src="docs/screenshots/map-phone-0.3.2.webp" alt="Telefonda xarita va pastdan chiqqan do'kon kartochkasi" width="21%">
</p>

## Shopping Journey: bir necha do'konga bitta yo'l

8 tagacha do'konni tanlang: sayt ularning eng qisqa tartibini topadi, xaritada raqamlar bilan ko'rsatadi va qavatdan qavatga
qaysi eskalator orqali o'tishni aytadi. "Bordim" bosilganda keyingi do'konga yo'l ochiladi. Do'konlarni botda ham tanlasa bo'ladi.
Tanlov faqat havolada turadi, bazaga yozilmaydi.

<p align="center">
  <img src="docs/screenshots/journey-0.6.0.webp" alt="Shopping Journey: xaritada raqamlangan do'konlar va yonida sayohat tartibi" width="73%">&nbsp;&nbsp;&nbsp;&nbsp;<img src="docs/screenshots/journey-phone-0.6.0.webp" alt="Telefonda Shopping Journey: butun qavat, yo'l va keyingi do'kon bitta ekranda" width="21%">
</p>

## QR navigatsiya: "Men shu yerdaman"

Bino ichida GPS aniq ishlamaydi. Shuning uchun kirish, eskalator va yo'laklarga QR kod qo'yiladi: xaridor uni skanerlaydi yoki xaritada
yonidagi do'konni bosadi, yo'l esa o'sha joydan chiziladi. Boshqa qavatda bo'lsa, avval eskalator yoki liftga olib boradi. Begona QR ochilmaydi, joy bazaga yozilmaydi.

<p align="center"><img src="docs/screenshots/qr-navigation-1.8.1.webp" alt="Telefonda: Men shu yerdaman tugmasi, QR skanerlangandan keyingi yo'l va boshqa qavatdagi joy" width="720"></p>

QR navigatsiya `QR_NAV=on` sozlamasi bilan yoqiladi: u bo'sh bo'lsa, tugma ko'rinmaydi. Yoqish tartibi: [docs/DEPLOY.md](docs/DEPLOY.md).

## "Siz uchun": ikki savol, mos do'konlar

Bosh sahifa ikki narsani so'raydi: nima maqsadda keldingiz va qaysi kategoriyalar qiziq. Shunga qarab 4 ta do'kon, aksiya va
tayyor yo'l taklif qiladi. Registratsiya yo'q, javob faqat brauzerda saqlanadi, uni istalgan payt o'zgartirish yoki o'chirish mumkin.

<p align="center"><img src="docs/screenshots/for-you-1.3.0.webp" alt="Siz uchun bo'limi: mos do'konlar, aksiya va tayyor yo'l" width="720"><br><br>
<img src="docs/screenshots/for-you-phone-1.3.0.webp" alt="Telefonda ikki savol, Siz uchun bo'limi va Qiziqishlarim oynasi" width="720"></p>

## Telegram'dan chiqmasdan

Botga "sharf" deb yozsangiz, mos do'konlarni topib beradi: rasmi, qavati va telefoni bilan. Menyuda kategoriyalar, aksiyalar,
manzil va ish vaqti ham bor. "Xaritada ko'rish" tugmasi saytni Telegram ichida (Mini App), kerakli qavatda ochadi. Bot faqat siz
tanlagan tilni eslab qoladi, `/delete` uni o'chiradi. Qisqa yo'riqnoma: [Qo'llanma](https://mall-portal-telegram.vercel.app/uz/help).

<p align="center"><img src="docs/screenshots/bot-1.3.0.webp" alt="Telegram bot: salomlashish va menyu tugmalari" width="300"></p>

## Raqamli kuponlar

Xaridor aksiyada "Kupon olish"ni bosadi va kuponni Telegram'da oladi: ro'yxatdan o'tmaydi, har kishiga bitta. QR kod har 30 soniyada
almashadi, shuning uchun skrinshot ishlamaydi. Kassir uni o'z panelida (`/cashier`) skanerlab tasdiqlaydi, kupon faqat bir marta ishlaydi,
adashsa 10 daqiqa ichida qaytaradi. Kupon bor do'kon xaritada, "Siz uchun"da va Shopping Journey'da belgilanadi.

<p align="center"><img src="docs/screenshots/coupons-1.6.0.webp" alt="Telefonda kupon olish, QR kodli kupon, kassirda tekshirish va tasdiqlash" width="720"></p>

Kuponlar `COUPONS=on` sozlamasi bilan yoqiladi: u bo'sh bo'lsa, saytda kupon ko'rinmaydi. Yoqish tartibi: [docs/DEPLOY.md](docs/DEPLOY.md).

## Admin paneli va audit log

Admin do'konlar, kategoriyalar, aksiyalar, joylar va savdo markazi ma'lumotini bitta joydan boshqaradi; o'zgarish saytda keyingi
so'rovda ko'rinadi. Muddati o'tgan aksiya o'zi yopiladi. Har bir o'zgarish kim, nima, qachon deb tarixga yoziladi: yozuv saqlanmasa,
o'zgarish ham saqlanmaydi. Rasmlar hozircha tayyor ro'yxatdan tanlanadi. Yo'riqnoma: [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md).

<p align="center"><img src="docs/screenshots/admin-home-0.4.0.webp" alt="Admin panel: do'konlar, aksiyalar va bo'sh joylar soni, ikki qavatdagi joylar" width="720"><br><br>
<img src="docs/screenshots/admin-stores-0.4.0.webp" alt="Admin panelda do'konlar ro'yxati: qidiruv, filtrlar va holat" width="720"></p>

## Analitika: faqat umumiy sonlar

Admin tashriflar, qidiruvlar, do'konlar, auditoriya va Shopping Journey sonlarini soat, kun, hafta va oy bo'yicha ko'radi. Ism, IP,
qidiruv matni yoki bot xabari yozilmaydi, har kim statistikada qatnashmaslikni tanlashi mumkin. Ma'lumot bo'lmasa, sahifa shuni aytadi.
Hisoblash `STATS=on` sozlamasi bilan yoqiladi, usiz hech narsa yozilmaydi.

<p align="center">
  <img src="docs/screenshots/analytics-1.3.0.webp" alt="Analitika sahifasi, sinov raqamlari bilan" width="720"><br><br>
  <img src="docs/screenshots/analytics-phone-1.3.0.webp" alt="Telefonda analitika: umumiy sonlar, auditoriya va Shopping Journey" width="720"><br>
  <sub>Rasmlardagi raqamlar sinov uchun o'ylab topilgan.</sub>
</p>

**Xarita:** do'konlar qanchalik ko'p tanlanganiga qarab bo'yaladi. Tanlov: xaritada marshrut chizilgan yoki do'kon Journey'ga qo'shilgan.

<p align="center">
  <img src="docs/screenshots/heatmap-1.4.0.webp" alt="Analitikadagi xarita: do'konlar tanlanishiga qarab yashildan qizilgacha bo'yalgan, yonida Dior sonlari" width="720"><br>
  <sub>Rasmdagi raqamlar sinov uchun o'ylab topilgan.</sub>
</p>

**Aksiyalar:** aksiyani ko'rishdan kassagacha bo'lgan yo'l, kuponlardan foydalanish darajasi va dinamikasi. Kuponlar o'z yozuvlaridan sanaladi, shuning uchun ikki marta hisoblanmaydi.

<p align="center">
  <img src="docs/screenshots/promotion-stats-1.6.0.webp" alt="Aksiyalar analitikasi: berilgan va ishlatilgan kuponlar, ko'rishdan kassagacha, kunlik grafik" width="720"><br>
  <sub>Rasmdagi raqamlar sinov uchun o'ylab topilgan.</sub>
</p>

---

# 2-qism: dasturchilar uchun

## Tizim qanday tuzilgan

Bitta Express ilovasi, bitta deploy (Vercel), bitta baza (MongoDB Atlas). Batafsil: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

- **Sahifalar** (`views/`, `src/controllers/`): Handlebars serverda render qiladi; sayt va Mini App uchun bir xil.
- **Servislar** (`src/services/`): qidiruv, aksiyalar, audit log; sayt ham, bot ham shularni chaqiradi. Admin o'zgarishi va audit yozuvi bitta tranzaksiyada saqlanadi.
- **Admin** (`/admin`): JWT `httpOnly` cookie, Argon2id, CSRF token, rate limit.
- **Bot** (`src/bot/`, `POST /bot/webhook`): grammY, webhook `secret_token` bilan. Bitta chat daqiqasiga 40 ta so'rov yubora oladi.
- **Mini App** (`public/js/telegram.js`): Telegram'ning skripti faqat Telegram ichida yuklanadi. Xaridor sahifalarida CSP: `src/middleware/shopperHeaders.ts`.
- **Shopping Journey** (`src/lib/journeyPlan.ts`, `views/journey.hbs`, `public/js/journey.js`): Dijkstra va barcha tartiblarni solishtirish. `src/lib/features.ts` dagi `JOURNEY = false` uni sayt va botdan o'chiradi.
- **QR navigatsiya** (`src/lib/navPoints.ts`, `public/js/scan.js`): kodda faqat `/q/<raqam>` turadi, yo'lni Shopping Journey'ning Dijkstra to'ri topadi.
- **Statistika** (`src/services/statsService.ts`, `statsReport.ts`): kunlik yig'indilar, takroriy to'plam bitta tranzaksiyada ushlanadi. Grafiklar serverda chizilgan SVG.
- **Xarita** (`src/lib/floorPlan.ts`, `views/map.hbs`, `public/js/map.js`): serverda chizilgan inline SVG + @panzoom/panzoom (telefonda pinch-zoom). JavaScript'siz ham do'kon tanlanadi.

## Kompyuterda ishga tushirish

Node.js 24 kerak (`nvm use`).

```bash
npm install
npm run seed
npm run seed:admin          # birinchi admin, .env dagi ADMIN_SEED_* dan
npm run search:reindex      # qidiruv qoidalari o'zgarganda
npm run check:transaction   # ixtiyoriy: Atlas tranzaksiyasini tekshiradi
npm test                    # avtomatik testlar (Atlas'ga tegmaydi)
npm run dev
npm run bot:dev             # sinov bot (boshqa terminalda)
```

Keyin <http://localhost:3000> ni oching. Baza uchun `.env.example` dan `.env` yarating va `MONGODB_URI` ni yozing; usiz sahifalar ochiladi, `/health` esa 503 qaytaradi.

## Saytga chiqarish (deploy)

[docs/DEPLOY.md](docs/DEPLOY.md): noldan o'rnatish, rollback, zaxira va tiklash.

## TZ dan farqlar va cheklovlar

6 bosqich, 0.1.0 dan 1.0.0 gacha, muddat 2026-12-27: [docs/STAGES.md](docs/STAGES.md).

TZ da bor, lekin bu versiyada yo'q: ijarachi kabineti va moderatsiya, 4 ta rol (bitta Admin roli bor), yangi qavat yaratish (2 ta tayyor qavat), 2FA va avtomatik zaxira. Mini App esa TZ dagi 2-bosqichdan oldinga olindi. Yana: admin rasm yuklamaydi, tayyor rasmlardan tanlaydi; bot faqat chat ID, til, oxirgi faollik vaqti va statistikada qatnashmaslik tanlovini saqlaydi (180 kunda o'chadi, `/delete` bilan darhol o'chiriladi). Sabablari va to'liq ro'yxat: [PRD 7.1](docs/PRD.md).

## Hujjatlar

[PRD](docs/PRD.md) · [Tadqiqot](docs/RESEARCH.md) · [Arxitektura](docs/ARCHITECTURE.md) · [Bosqichlar](docs/STAGES.md) · [Qarorlar](docs/decisions.md) · [Ochiq savollar](docs/OPEN_QUESTIONS.md) · [O'zgarishlar tarixi](CHANGELOG.md) · [Portfolio: nimani o'rgandim](PORTFOLIO.md)

<sub>Mohirdev shabloni asosida qurilgan: guide/README.md.</sub>
