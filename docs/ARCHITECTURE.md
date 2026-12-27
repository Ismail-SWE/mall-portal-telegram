# Arxitektura: Mohir Mall

| | |
|---|---|
| **Faza** | 3 — Planning |
| **Sana** | 2026-12-20 (v2: mustaqil audit bo'yicha yangilandi) |
| **Holat** | Dasturchi tasdiqlagan (2026-12-20) |
| **Asos** | `docs/PRD.md` v0.3, `docs/RESEARCH.md`, `docs/decisions.md` |

**Qanday o'qish kerak.** 1-bo'lim butun arxitekturani bir sahifada beradi. Qolgan bo'limlar Build paytida ma'lumotnoma.
Atamalar `RESEARCH.md` dagi lug'atda va shu hujjat oxirida (12-bo'lim).

---

## 1. Qisqacha

- **Bitta ilova, bitta deploy, bitta baza.** Bitta Express 5 + TypeScript ilovasi: veb-portal, Mini App (o'sha sahifalar
  Telegram ichida), admin panel, Telegram bot webhook'i va `GET /health`.
- **Sahifalar serverda tayyorlanadi** (Handlebars). Brauzerda faqat kichik skriptlar: jonli qidiruv, xarita, Telegram sozlamalari.
- **Ma'lumot MongoDB Atlas'da**, rasmlar Vercel Blob'da (bazada faqat URL). **Kesh yo'q**: har so'rov bazadan o'qiydi, shuning
  uchun admin o'zgarishi keyingi so'rovdayoq sayt, bot va Mini App'da bir xil (F12).
- **Qatlamlar:** `routes → controllers → services → models`. Qidiruv, aksiya muddati va audit log faqat `services/` da.
- **Har bir admin o'zgarishi va uning audit yozuvi bitta tranzaksiyada**: yo ikkalasi saqlanadi, yo hech biri (F17).
- **Qavatlar va zonalar repodagi SVG dan keladi**, zona ID lari 1-kundan o'zgarmaydi; bitta zonada bitta faol do'kon
  (bazadagi yagona indeks kafolatlaydi).
- **Xavfsizlik:** Argon2id, JWT cookie + sessiya versiyasi, login rate limit, CSRF token, webhook `secret_token`, fayl
  formatini tekshirish, barcha sirlar `.env` da.

```mermaid
flowchart LR
  Shopper["Xaridor (brauzer)"] -->|HTTPS| App
  TG["Telegram (bot chat va Mini App)"] -->|"webhook POST /bot/webhook"| App
  TG -->|"Mini App = sayt sahifalari"| App
  Admin["Admin (brauzer)"] -->|"HTTPS, /admin"| App
  subgraph Vercel["Vercel (bitta funksiya)"]
    App["Express 5 + TypeScript<br/>Handlebars sahifalar<br/>grammY bot<br/>services/"]
  end
  App -->|"Mongoose, TLS, alohida DB foydalanuvchi"| DB[("MongoDB Atlas (Free)")]
  App -->|"rasm yuklash"| Blob[("Vercel Blob")]
  Shopper -->|"rasmlar (CDN)"| Blob
  App -->|"Bot API: sendMessage"| TG
```

### Foydalanuvchilar va yuklama (guide/03: "kim ishlatadi va qancha odam?")
| Kim | Qancha (demo maqsadi, **ASSUMPTION A14**) |
|---|---|
| Admin | 1 ta demo akkaunt |
| Xaridorlar | Bir vaqtda ~10 sinovchi (ustoz, sharhlovchilar, telefon sinovlari) |
| Ma'lumot | 2 qavat, 28 zona, 24 do'kon, 6 kategoriya, ~6 aksiya, ~30 rasm |
| Pullik servislar | 0 so'm: Vercel Hobby, Atlas Free, Blob bepul limiti, Telegram bepul |

Bu buyurtmachining trafik bashorati emas. Haqiqiy savdo markaziga topshirishda tarif, monitoring va backup qayta ko'riladi
(Vercel Hobby faqat notijorat foydalanish uchun, RESEARCH 8).

---

## 2. Stack

| Qatlam | Texnologiya | Qaror |
|---|---|---|
| Til va runtime | Node.js LTS + TypeScript (strict), `"type": "module"` | MVP stack |
| Web framework | Express 5 | MVP stack |
| Sahifalar | Handlebars (`express-handlebars`), layout + partials | MVP stack |
| Brauzer JS | Jonli qidiruv: oddiy JavaScript, `public/js/search.js`, build'siz (`decisions.md`, 2026-12-23). Harakat: `motion.js` (GSAP, `public/vendor/`), `carousel.js`, `hero.js`, umumiy pauza `live.js`. Xarita: `map.js` (build'siz, `decisions.md`, 2026-12-25) | Planning |
| Xarita | Inline SVG + **`@panzoom/panzoom`** (pinch-zoom o'zida bor, MIT, ~3.7 kB) | **Audit'dan keyin o'zgardi** (6-bo'lim) |
| Baza | MongoDB Atlas Free + Mongoose; tranzaksiyalar | MVP stack + audit |
| Validatsiya | `zod` | Planning |
| Auth | JWT (HS256, 8 soat, `jsonwebtoken`) `httpOnly` cookie + `sessionVersion`; parol `@node-rs/argon2` | Planning + audit |
| CSRF | Sessiyaga bog'langan HMAC token + `SameSite=Strict` + `Origin` tekshiruvi | Planning |
| Rate limit | `rate-limiter-flexible` (MongoDB'da) | RESEARCH 6.1 |
| Fayl yuklash (hali yo'q: tayyor rasmlardan tanlanadi, `src/lib/pictures.ts`, `decisions.md` 2026-12-25) | `multer` (xotirada, 1 fayl, ≤ 2 MB) + `sharp` bilan haqiqiy rasm tekshiruvi → `@vercel/blob` | Planning + audit |
| Bot | grammY, webhook; lokalda **alohida test bot** bilan long polling | Planning + audit |
| Xavfsizlik sarlavhalari | `helmet` (CSP: Telegram SDK va Blob domeniga aniq ruxsat) | Planning + audit |
| Testlar | Vitest + Supertest + `mongodb-memory-server` (`MongoMemoryReplSet`) | Planning + audit |
| CI | GitHub Actions (to'liq testlar) + Vercel Deployment Checks | **Audit'dan keyin o'zgardi** |
| Hosting | Vercel Hobby | MVP stack |

Versiyalar Stage 1 da `npm install` paytida `package-lock.json` da qotiriladi; Node versiyasi `package.json` `engines` da.

---

## 3. Ma'lumotlar modeli

Ikki tilli matn: `{ uz: string, ru: string }` (`I18n`). Hamma kolleksiyada `createdAt`, `updatedAt`.

```mermaid
erDiagram
  CATEGORY ||--o{ STORE : "categoryId"
  FLOOR ||--o{ STORE : "floorId + zoneId"
  STORE ||--o{ PROMOTION : "storeId (faqat store turida)"
  ADMIN ||--o{ AUDIT_LOG : "adminId"
  MALL_SETTINGS
  BOT_CHAT
```

### 3.1 Barqaror identifikatorlar (1-kundan)

| Qavat | Zonalar | Seed'dagi do'konlar | Bo'sh zona |
|---|---|---|---|
| 1 | `z-1-01` … `z-1-07` | 6 ta: `z-1-01` … `z-1-06` | `z-1-07` |
| 2 | `z-2-01` … `z-2-07` | 6 ta: `z-2-01` … `z-2-06` | `z-2-07` |

- Zona ID si **bir marta beriladi va hech qachon o'zgarmaydi**. Stage 3 dagi SVG aynan shu ID larni ishlatadi.
- Bo'sh zonalar admin "yangi do'kon qo'shish" sinovi uchun (Stage 4). 28 zona / 24 do'kon bizning taklifimiz, buyurtmachi soni emas (A1).
- Do'kon `slug`, kategoriya `slug` va qavat `number` ham barqaror kalitlar: seed ularni topish uchun ishlatadi.

### 3.2 `mallSettings` (bitta hujjat)
`name`, `about`, `address`, `workingHours` (I18n); `phone` (E.164: `+998XXXXXXXXX`); `telegramUrl` (`https://t.me/...`);
`mapUrl` (faqat `yandex.uz`, `yandex.ru`, `maps.google.com`, `google.com/maps` domenlari); `heroImageUrl` (faqat Blob domeni yoki `/img/`).

### 3.3 `categories`
`slug` (unique), `name` (I18n), `order`, `isActive`. **Faol do'koni bor kategoriyani o'chirib ham, faolsizlantirib ham bo'lmaydi**: avval do'konlar boshqa kategoriyaga ko'chiriladi (service tekshiradi, xato matni aytadi).

### 3.4 `floors` (qavatlar ro'yxati repodan keladi)
| Maydon | Tur | Izoh |
|---|---|---|
| `number` | number, unique | 1, 2 |
| `name` | I18n | Admin tahrirlaydi |
| `svgKey` | `"floor-1" \| "floor-2"` | **Kod ichidagi ro'yxatdan** tanlanadi; foydalanuvchi matni fayl yo'liga aylanmaydi |
| `zones` | `[{ zoneId, label }]` | `zoneId` repodan, `label` ni admin tahrirlaydi |

**MVP qavat boshqaruvi (dasturchi tasdiqladi 2026-12-20, OPEN_QUESTIONS #18):** admin qavat nomini va zona yorliqlarini
tahrirlaydi, do'konni bo'sh zonaga biriktiradi. Yangi qavat qo'shish = dasturchi repoga yangi SVG va seed qatorini qo'shadi
(qavat rejasi chizma ishi, admin forma bilan qila olmaydi). Qavatni o'chirish va faolsizlantirish yo'q. **Cheklov:** hozircha faqat ikkita tayyor qavat bilan ishlanadi; yangi qavat yaratish keyingi versiyaga qoldirilgan. Bu F11 ni toraytiradi,
PRD da (F11, 7 va 7.1) ochiq yozilgan.

### 3.5 `stores`
| Maydon | Tur | Izoh |
|---|---|---|
| `slug` | string, unique | Nom tahrirlansa ham **o'zgarmaydi** (eski bot va ulashilgan havolalar ishlaydi) |
| `name`, `description`, `workingHours` | I18n | `workingHours` bo'sh bo'lsa savdo markazi vaqti |
| `categoryId`, `floorId` | ObjectId | |
| `zoneId` | string | O'sha qavatning `zones` ro'yxatidan bo'lishi shart (service tekshiradi) |
| `keywords` | string[] | "krossovka", "sharf" |
| `phone` | string | E.164 ga keltiriladi |
| `telegramUrl` | string | `@username` → `https://t.me/username` ga aylantirib saqlanadi |
| `logoUrl`, `imageUrl` | string | Faqat Blob domeni yoki `/img/...` (demo rasmlar: `/img/photos/<slug>.webp`) |
| `isActive` | boolean | |
| `searchText` | string | Aynan moslik uchun: nomlar va kalit so'zlar, kichik harf, apostroflar tenglashtirilgan, `\|` bilan ajratilgan |
| `searchKey` | string | Normallashtirilgan shakl, xuddi shunday `\|` bilan ajratilgan |

**Indekslar:** `slug` unique; **`{ floorId, zoneId }` unique, faqat `isActive: true` uchun** (partial index). Shunda bir vaqtda
kelgan ikki so'rovdan faqat bittasi zonani egallaydi, ikkinchisi "Bu joy band" xabarini oladi; qayta faollashtirishda ham
shu qoida ishlaydi ([MongoDB partial indexes](https://www.mongodb.com/docs/manual/core/index-partial/)).

`searchText` va `searchKey` **service'da** hisoblanadi (`storeService.create/update` va seed), Mongoose hook'ida emas:
`pre('save')` hook'i `findOneAndUpdate` orqali tahrirda ishlamaydi ([Mongoose middleware](https://mongoosejs.com/docs/middleware.html)).
Qoidalar o'zgarsa `npm run search:reindex` hammasini qayta hisoblaydi.

Do'konga aksiya bog'langan bo'lsa **o'chirib bo'lmaydi**: avval aksiyalarni o'chirish yoki do'konni faolsizlantirish kerak.

### 3.6 `promotions`
| Maydon | Tur | Izoh |
|---|---|---|
| `type` | `"mall" \| "store"` | Do'kon aksiyasi hech qachon avtomatik umumiy aksiyaga aylanmaydi |
| `storeId` | ObjectId | `type = "store"` da majburiy, `"mall"` da yo'q |
| `title`, `terms` | I18n | |
| `imageUrl` | string | |
| `discountPercent` | number, ixtiyoriy | 1–90 butun son; faqat "−20%" belgisi uchun. Oddiy foiz bo'lmagan aksiyada bo'sh |
| `startsAt` | Date (UTC) | Toshkent kunining boshlanishi (00:00 Toshkent) |
| `endsAt` | Date (UTC) | **Tugash kunidan keyingi kunning boshlanishi** (00:00 Toshkent), ya'ni chegara kirmaydi |
| `isActive` | boolean | |

**Faol aksiya qoidasi bitta joyda** (`promotionService.activeFilter(now)`):
`isActive && startsAt ≤ now < endsAt`, do'kon aksiyasi bo'lsa do'kon ham faol. Forma: tugash sanasi boshlanishdan oldin bo'lsa xato.

| 27-dekabr oxirigacha aksiya (`endsAt` = 2026-12-27T19:00:00Z) | Natija |
|---|---|
| 27-dek 23:59:59.999 Toshkent (18:59:59.999 UTC) | Ko'rinadi |
| 28-dek 00:00:00.000 Toshkent (19:00:00.000 UTC) | Yashiriladi |
| O'chirilgan aksiya, yopiq do'kon yoki hali boshlanmagan | Ko'rinmaydi |

### 3.7 `admins`
`email` (unique), `name`, `passwordHash` (Argon2id), `role: "admin"`, `isActive`, **`sessionVersion`** (number).
JWT ichida `sv` bor; har himoyalangan so'rovda admin faol va `sv === sessionVersion` ekanligi tekshiriladi. Logout
`sessionVersion` ni oshiradi, shuning uchun eski cookie darhol yaroqsiz bo'ladi (denylist kerak emas).

### 3.8 `auditLogs` (faqat qo'shiladi)
`adminId`, `adminName`, `action` (`create | update | delete | deactivate | activate | login | logout`), `entityType`,
`entityId`, `entityName`, `createdAt`. Ilovada tahrir va o'chirish kodi yo'q. Parol, token, cookie yozilmaydi.

### 3.9 `botChats`
`chatId` (unique), `lang`, `lastActiveAt`. Faqat bot tilni eslashi uchun (PRD A12). Boshqa hech narsa saqlanmaydi: ism, telefon va xabar matni yozilmaydi va logga ham tushmaydi. Haqiqiy chat ID lar demo do'kon ma'lumotidan (seed) ajratiladi va ochiq repoga, loglarga yoki skrinshotlarga tushmaydi.
- **Avtomatik o'chirish:** `lastActiveAt` bo'yicha TTL indeks (`expireAfterSeconds` = 180 kun). MongoDB TTL jarayoni yozuvni 180 kundan keyin, odatda bir daqiqa ichida emas, bir oz kechikib o'chiradi; bu maqsad uchun yetarli.
- **`lastActiveAt` yangilanishi:** foydalanuvchi har xabar yuborganda emas, oxirgi yangilanishdan 24 soatdan ko'p o'tgan bo'lsa (ortiqcha yozuvlar Atlas'ning 100 op/s limitini yemasligi uchun).
- **Foydalanuvchi so'rasa o'chirish:** menyuda "Ma'lumotimni o'chirish" tugmasi va `/delete` buyrug'i yozuvni darhol o'chiradi va tasdiq xabarini yuboradi. Til tanlanmagan yoki o'chirilgan bo'lsa, bot foydalanuvchining Telegram tili bo'yicha yozadi (ruscha bo'lsa rus, aks holda o'zbek) va buni saqlamaydi. Yozuv faqat til tanlanganda paydo bo'ladi.
- Foydalanuvchi botni bloklasa (`my_chat_member` → `kicked`) yozuv ham o'chiriladi.
- `noStats: true`: foydalanuvchi statistikada qatnashmaslikni so'ragan (faqat so'raganda yoziladi). `/delete` uni ham o'chiradi.

### 3.10 `rateLimits`
`rate-limiter-flexible` boshqaradi: `key` (unique), `points`, `expire` (TTL indeks). `key` da IP manzilning o'zi emas, SHA-256 izi turadi
(IPv6 da /64 tarmoq bitta tashrifchi). Yozuv oynasi tugagach MongoDB uni o'zi o'chiradi (TTL ishi odatda daqiqada bir marta ishlaydi).

### 3.11 `statDays` va `statReceipts` (1.1.0, faqat `STATS=on` bo'lsa yaratiladi)
- `statDays`: `_id` = `kun|kanal|til|qurilma` (masalan `2026-12-28|site|uz|phone`), ichida faqat sonlar: `n` (umumiy), `h.0`–`h.23` (7 ta asosiy
  son soatlar bo'yicha), `pages`, `bot`, `stores`, `categories`, `promotions`, `aims` (tashrif maqsadi), `pairs` (birga tanlangan do'konlar), `sets` (butun to'plamlar, bitta yozuvda
  ko'pi bilan 50 xil: joy tugasa, bir marta uchragani o'rnini bo'shatadi). TTL: 13 oy.
- `statReceipts`: sanalgan to'plamning tasodifiy raqami va vaqti. TTL: 2 kun.
- Kim ekanini bildiradigan hech narsa yo'q: IP, brauzer nomi, chat ID, qidiruv yoki xabar matni yozilmaydi.
- Hajm: hamma maydon to'la bo'lgan eng yomon holatda 13 oyda 53 MB (2026-12-26 da mahalliy bazada `sets` siz o'lchandi).
  `sets` eng yomon holatda yana taxminan 17 MB qo'shadi (o'lchanmagan, hisoblab chiqilgan).

### 3.12 Kuponlar (1.5.0, faqat `COUPONS` yoqilganda, birinchi ishlatishda yaratiladi)
- `couponCampaigns`: bitta aksiyaning kuponlari. `promotionId` (unique), `limit`, `issued`, `useUntil`, `status` (`active`, `paused`, `cancelled`) va
  va'daning **nusxasi** (sarlavha, shart, foiz, do'kon nomi): aksiya o'zgarsa yoki o'chsa ham kupon o'zgarmaydi.
- `coupons`: bitta yozuv = bitta kupon. `code` (8 belgi, unique), `key` (o'zgaruvchi raqamlar kaliti, oddiy so'rovda qaytmaydi), `status`, `expiresAt`, `used`, `undone`,
  `counted`. Kimniki ekani yozilmaydi. TTL: oxirgi kundan 13 oy keyin.
- `couponHolders`: `_id` = HMAC(`COUPON_SECRET`, kampaniya + Telegram raqami), `couponId`. "Bir kishiga bitta" qoidasi shu `_id` ning takrorlanmasligi. Raqamning o'zi yo'q.
  TTL: oxirgi kundan 30 kun keyin. `/delete` faqat `couponId` ni o'chiradi.
- `cashiers`: `login` (unique), Argon2id parol izi, `storeId`, `sessionVersion`, `isActive`. Adminlardan alohida jadval.

---

## 4. Marshrutlar va ularning tartibi

Express'da marshrut tartibi muhim. `GET /:lang` birinchi tursa, `/health` yoki `/admin` ni til deb qabul qilishi mumkin.
Express 5 da `/:lang(uz|ru)` kabi regex yozuv ham yo'q. Shuning uchun:

1. Maxsus marshrutlar: `/health`, `/bot/webhook`, `/api/*`, `/admin/*`, `/sitemap.xml`, `/robots.txt`.
2. `/` → brauzer tiliga qarab `/uz` yoki `/ru` ga 302.
3. Bitta `publicRouter` **ikki marta ulanadi**: `app.use("/uz", ...)` va `app.use("/ru", ...)`; til `req.baseUrl` dan olinadi.
4. Eng oxirida 404 (`/xx` → tushunarli 404 sahifa, uz tilida) va xato middleware.

### 4.1 Xaridor (sayt va Mini App)
| Marshrut | Sahifa | PRD |
|---|---|---|
| `GET /{uz,ru}` | Bosh sahifa | F1 |
| `GET /{uz,ru}/stores?q=&category=&floor=` | Katalog + qidiruv + filtrlar (filtrlar URL'da) | F2, F3 |
| `GET /{uz,ru}/stores/:slug` | Do'kon kartochkasi | F6 |
| `GET /{uz,ru}/map?floor=&store=&room=&from=` | Xarita | F4, F5 |
| `GET /{uz,ru}/journey?stores=&done=&from=&floor=` | Shopping Journey: tanlash, yo'l, yakun | F25 |
| `GET /{uz,ru}/for-you?aim=&categories=` | "Siz uchun" bo'limining ichi, sahifasiz (bosh sahifa uni o'zi oladi) | F26 |
| `GET /{uz,ru}/promotions` | Faol aksiyalar | F7, F8 |
| `GET /{uz,ru}/coupons?coupon=&promotion=` | "Kuponlarim": hammaga bitta sahifa, ichini `public/js/coupons.js` to'ldiradi (1.5.0) | F27 |
| `GET/POST /api/coupons?lang=` | Shu odamning kuponlari; kupon olish. `Authorization: tma <initData>`, `no-store` | F27 |
| `GET /{uz,ru}/about`, `/{uz,ru}/help` | Biz haqimizda; qisqa yo'riqnoma | F1, F24 |
| `GET /api/search?q=&category=&floor=&lang=` | Jonli qidiruv JSON; **katalog bilan bir xil parametrlar** | F3 |
| `POST /api/stats`, `POST /api/stats/choice` | Hodisalar to'plami; statistikada qatnashish tanlovi. Javobda ma'lumot yo'q (204) | F14 |
| `GET /health` | Baza ishlasa 200 `{ status: "ok", version, commit, db: "ok" }`; baza sozlanmagan yoki uzilgan bo'lsa 503 `{ status: "degraded", version, commit, db: "down" }`; baza tiklanganda o'zi 200 ga qaytadi | AGENTS 5 |

**Katalog parametrlari** (`validators/searchQuery.ts`): noto'g'ri yoki takrorlangan parametr e'tiborga olinmaydi (400 emas), `q` 100 belgigacha
qisqartiriladi. `canonical` va `hreflang` filtrsiz manzilni `PUBLIC_BASE_URL` dan quradi; u sozlanmagan bo'lsa bu teglar chiqmaydi.

**Til almashtirgich** shu yo'l va query'ni saqlaydi: `/uz/map?store=adidas` ↔ `/ru/map?store=adidas`.
**Admin panel interfeysi faqat o'zbek tilida**, kontent esa ikki tilda kiritiladi (**ASSUMPTION A13**, F13 xaridor interfeysi uchun).

**Katalogdan xaritaga:** do'kon nomi kartochkaga olib boradi; yonidagi "Xaritada" tugmasi **to'g'ridan-to'g'ri** `/map?store=` ni
ochadi (bitta bosish). Kartochkada ham shu tugma. Xaritada zona bosilsa qisqa kartochka chiqadi.

**`/map` qoidalari:** `store` va `floor` zid bo'lsa do'konning haqiqiy qavati ustun. Noma'lum yoki faolsiz do'kon: hech qaysi
zona belgilanmaydi, "Do'kon topilmadi" xabari va katalogga havola, sahifa 404 holat kodi bilan. `from=1|2`: yo'l qaysi kirishdan
(2-qavatda eskalatordan) boshlanadi; berilmasa, joyga yaqinrog'i.

**`/journey`:** hamma holat manzilda (`stores`, `done`, `from`, `floor`), bazaga hech narsa yozilmaydi. `src/lib/journeyPlan.ts` xarita
yo'laklaridan to'r tuzadi, ikki nuqta orasini Dijkstra, tartibni esa barcha variantlarni solishtirish topadi. Noma'lum yoki yashirilgan
do'kon tushirib qoldiriladi va bu aytiladi. `public/js/journey.js` keyingi qadamni sahifani yangilamasdan ochadi va oxirgi sayohatni
12 soat shu telefonda eslaydi. Botda tanlov xabar ichidagi havolada turadi. O'chirish: `src/lib/features.ts` dagi `JOURNEY = false`.

### 4.2 Admin panel (`/admin`)
| Marshrut | Vazifa | PRD |
|---|---|---|
| `GET/POST /admin/login`, `POST /admin/logout` | Kirish / chiqish | F11 |
| `GET /admin` | Boshqaruv paneli | F11 |
| `/admin/stores`, `/admin/categories`, `/admin/promotions` | Ro'yxat, `new`, `:id` (tahrir), `POST :id/show`, `POST :id/hide`, `POST :id/delete` | F11 |
| `/admin/floors` | Qavat nomi va zona yorliqlari, zonalar bandligi | F11 (toraytirilgan, #18) |
| `GET/POST /admin/settings` | Savdo markazi ma'lumotlari | F11 |
| `GET /admin/analytics`, `POST /admin/analytics/browser` | Statistika; shu brauzerni hisobdan chiqarish yoki qaytarish. `?by=hour\|day\|week\|month`: sahifa ko'rishlar grafigi | F14 |
| `GET /admin/analytics/audience`, `/stores?q=&sort=`, `/stores/:slug`, `/journeys` | Auditoriya; do'konlar va qidiruv; bitta do'kon; Journey (1.3.0) | F14 |
| `GET /admin/analytics/map?floor=&store=` | Qavat chizmasi, do'konlar tanlanishiga qarab bo'yalgan (1.4.0) | F14 |
| `GET /admin/analytics/promotions?store=&category=&promotion=&by=&sort=` | Aksiyalar va kuponlar: ko'rishdan kassagacha, foydalanish darajasi, dinamika (1.6.0) | F14, F27 |
| `GET /admin/audit` | Audit log (sahifalangan, eng yangisi tepada) | F17 |

| `/admin/promotions/:id/coupons`, `/admin/cashiers` | Kuponlar (to'xtatish, bekor qilish, kod bo'yicha topish), kassirlar. `COUPONS` o'chiq bo'lsa 404 | F27 |

**Kassir paneli (`/cashier`, 1.5.0):** `login`, `language/:lang`, bosh sahifa (skaner), `POST check`, `POST redeem`, `POST undo`, `history`, `POST logout`.
O'z cookie'si (`mm_cashier`, `Path=/cashier`, 12 soat), o'z ko'rinishi (`views/layouts/cashier.hbs`) va o'z limitlari bor.

### 4.3 Telegram
`POST /bot/webhook`: `X-Telegram-Bot-Api-Secret-Token` mos kelmasa 401. Admin cookie yoki CSRF talab qilinmaydi.

---

## 5. Asosiy oqimlar

### 5.1 Qidiruv (F3)
```mermaid
sequenceDiagram
  participant U as Xaridor (sayt / bot)
  participant S as searchService
  participant DB as MongoDB
  U->>S: search({ q: "şarf", category, floor, lang })
  S->>S: exact = simplify(q); key = normalize(q)
  S->>DB: faol do'konlar + category/floor filtri
  S->>S: 1) searchText ichida exact (aynan mos)
  S->>S: 2) searchKey ichida key (faqat normallashtirish orqali), takrorlar olib tashlanadi
  S-->>U: [aynan moslar..., qolganlari...]
```
- **Natijalar tartibi** (har daraja ichida avval aynan mos, keyin faqat normallashtirish orqali topilganlar): 1) to'liq nom teng ("Nur" → "Nur"), 2) so'z yoki nom boshi mos ("Nur" → "Nur Optika", "Nuron"), 3) nom ichida bor, 4) kalit so'z, 5) kategoriya nomi. Shunda "Nur" so'rovida "Nur" do'koni "Nuron" dan oldin chiqadi. Daraja bir xil bo'lsa nom bo'yicha alifbo.
  Kategoriya nomi do'konga nusxalanmaydi, qidiruv paytida kategoriyaning o'zidan o'qiladi: nomi o'zgarsa `search:reindex` kerak emas. Bo'sh so'rov filtrdan o'tgan barcha do'konlarni alifbo bo'yicha beradi.
- Matn server xotirasida solishtiriladi va baza so'roviga hech qachon kirmaydi (regex yoki operator bo'la olmaydi).
- `simplify()`: Unicode NFC, kichik harf, barcha apostrof turlari (' ʻ ʼ ‘ ’ `) bitta belgiga.
- `normalize()` tartibi muhim: NFC → kichik harf → **ş→sh, ç→ch, ğ→g, ö/õ→o** → kirill→lotin (е so'z boshida va unlidan keyin
  ye, ц unlidan keyin ts aks holda s, щ→sh, ы→i) → apostroflar olib tashlanadi → qolgan diakritikalar (NFD) olib tashlanadi.
  Agar diakritikalar avval olib tashlansa, ş oddiy s ga aylanib "sharf" bilan mos kelmay qoladi.
- Testlar NFC va NFD (ajratilgan belgilar) shakllarini, ruscha asl nomni (masalan, "Детский мир") ham tekshiradi.
- Jonli qidiruv: 300 ms kutish (debounce), eski so'rov `AbortController` bilan bekor qilinadi, shunda eski javob yangisini bosmaydi.
  JS ishlamasa yoki API xato/429 bersa oddiy forma ishlaydi. Javobdan keyin URL va til havolasi filtrlarga moslanadi; kartalar `textContent` bilan to'ldiriladi.

### 5.2 Admin o'zgarishi va audit (F11, F12, F17)
1. `requireAdmin`: JWT, admin faol, `sv` mos.
2. `Origin` tekshiruvi (sarlavha yo'q, `null` yoki begona bo'lsa rad etiladi; faqat `PUBLIC_BASE_URL` manbasi o'tadi), keyin forma o'qiladi (fayl bo'lsa `multer`: 1 fayl, ≤ 2 MB), keyin CSRF token (noto'g'ri token → 403 va ma'lumot o'zgarmaydi), keyin `zod`.
   Bular o'tmaguncha Blob yoki bazaga hech narsa yozilmaydi.
3. Rasm bo'lsa: fayl **haqiqatan ochiladi** (`sharp` metadata: JPEG/PNG/WebP), o'lchami ≤ 4000×4000 px va hajmi ≤ 2 MB; faqat dastlabki baytlarga tayanilmaydi → Blob'ga yangi nom bilan yuklash. Vaqt yetmasa: tayyor demo rasmlardan tanlash (STAGES 4).
4. **Tranzaksiya** (`withAudit(session => ...)` yordamchisi): do'kon saqlanadi **va** audit yozuvi qo'shiladi, ikkalasi bir
   `session` bilan (`src/services/auditService.ts`, `contentService.ts`). Biri yiqilsa ikkalasi bekor ([MongoDB transactions](https://www.mongodb.com/docs/manual/core/transactions/),
   [Mongoose](https://mongoosejs.com/docs/transactions.html)). Atlas Free klasteri 3 nodali replica set, tranzaksiyalar ishlaydi.
5. Tranzaksiya yiqilsa va yangi rasm yuklangan bo'lsa, u Blob'dan o'chiriladi; eski rasm o'z joyida qoladi.
6. Keyingi so'rovda sayt, bot va Mini App yangi qiymatni ko'radi (har saqlashdan keyin `forgetPages()` Vercel'dagi saqlangan sahifalarni `pages` tegi bo'yicha o'chiradi; API va bot keshlanmaydi). Avval yuborilgan Telegram xabarlari va ochiq
   sahifalar o'zi yangilanmaydi (bu alohida funksiya, MVP da yo'q).

### 5.3 Admin kirishi
1. `POST /admin/login`: `Origin` tekshiruvi; rate limit: **bir email uchun 15 daqiqada 5 ta xato urinish, keyingisi 429**;
   bir IP uchun 15 daqiqada 20 ta. IP `x-forwarded-for` dan Vercel orqali to'g'ri olinadi (`trust proxy`), Stage 1 da tekshiriladi.
2. Parol to'g'ri: **avval** `login` audit yozuvi, **keyin** JWT cookie `mm_admin` (`httpOnly; Secure; SameSite=Strict; Path=/admin`).
   Audit yozilmasa kirish berilmaydi. Muvaffaqiyatli kirish xatolar hisoblagichini tozalaydi.
3. Xato: har doim bir xil matn.
4. Logout: `sessionVersion++`, cookie aynan `Path=/admin` bilan tozalanadi, audit.

Login formasida CSRF token yo'q, faqat qat'iy `Origin` tekshiruvi: yo'q, `null` yoki begona manba rad etiladi (sabab 6-bo'limda; bitta admin borligi manbani tekshirish o'rnini bosmaydi).

### 5.4 Telegram bot (F9)
- Menyu: **Do'kon topish** (ichida: matn bilan qidirish yoki kategoriya tanlash), Aksiyalar, Qavatlar xaritasi, Biz haqimizda,
  Manzil va ish vaqti, Bog'lanish, Til, Ma'lumotimni o'chirish (`/delete`).
- Do'kon xabari: rasm, tavsif, qavat, telefon, Telegram + "Xaritada ko'rish" `web_app` tugmasi. URL **to'liq HTTPS**:
  `PUBLIC_BASE_URL + "/" + lang + "/map?store=" + slug`. `PUBLIC_BASE_URL` = production domeni (Vercel preview havolalari
  himoyalangan bo'lishi mumkin, Telegram'da ishlatilmaydi).
- Handler'lar kontent kolleksiyalarini faqat o'qiydi. Kuponlardan tashqari (5.9) ular yozadigan yagona kolleksiya `botChats`: til tanlash, `lastActiveAt` (24 soatda bir marta), `/delete` va bloklash. Bu amallarning hammasi takrorlansa zarar qilmaydi (bir xil qiymatni qayta yozish, bo'lmagan yozuvni o'chirish), shuning uchun Telegram bir update'ni qayta yuborsa ham tanlov buzilmaydi va `update_id` saqlanmaydi (6-bo'lim). Qolgan xavf: bir xil update ikki marta kelsa, foydalanuvchiga javob xabari ikki marta yuborilishi mumkin; webhook tez javob berishi (2xx) buni deyarli yo'q qiladi, qolgan kam hollar MVP uchun qabul qilinadi.
- **Ikki bot:** `@MohirMallBot` (production, faqat webhook) va `@MohirMallDevBot` (lokal, long polling). Bitta bot bir vaqtda
  webhook va polling bilan ishlay olmaydi ([Bot API getUpdates](https://core.telegram.org/bots/api#getupdates)).
- **Fayllar:** `src/bot/bot.ts` (buyruq va tugmalar), `src/bot/screens.ts` (matn va tugmalar, bazaga murojaat qilmaydi), `src/services/botChatService.ts` (til).
- **Cheklovlar:** bitta chat daqiqasiga 40 ta so'rov, xotirada; ortig'iga bir marta javob beriladi. Boshlangan update Telegram sekin bo'lsa ham 200 oladi, qayta yuborilmaydi. Faqat "bloklandi" xabari baza ishlamasa 503 oladi, shunda Telegram uni qayta yuboradi.
- **Rasm:** `sendPhoto` rasm manzili bilan; Telegram rad etsa, faqat matn yuboriladi.
- `scripts/set-webhook.ts` webhook'ni `secret_token` bilan o'rnatadi, buyruqlar ro'yxati va menyu tugmasini yozadi va `getWebhookInfo` natijasini (URL, navbat, oxirgi xato) chiqaradi.

### 5.5 Mini App (F10)
Mini App = shu sayt. `public/js/telegram.js` faqat Telegram ichida `https://telegram.org/js/telegram-web-app.js` ni yuklaydi (oddiy brauzer undan hech narsa so'ramaydi), keyin:
`ready()`, `expand()`, panel ranglari, safe-area, `BackButton`:
sahifa tarixi bo'lsa `history.back()` (katalog filtrlari URL'da, shuning uchun saqlanadi), bo'lmasa (botdan to'g'ridan-to'g'ri
xaritaga kirilgan) shu tildagi katalogga, undan bosh sahifaga o'tadi. Bu o'tish tarixda joriy sahifa o'rnini egallaydi, aks holda "Orqaga" ikki sahifa orasida aylanib qolardi.

**Ranglar.** Telegram temasi qanday bo'lsa ham saytning o'z ranglari qoladi (dasturchi qarori, 2026-12-25); Telegram'ning yuqori va pastki paneli sahifa rangiga bo'yaladi. `views/inline/telegram-start.js` Telegram ma'lumotini keyingi sahifalar uchun saqlab qo'yadi.

**Foydalanuvchi kimligi faqat kuponlarda ishlatiladi (1.5.0).** Qolgan sahifalar hammaga bir xil. Kuponda server `initData` imzosini tekshiradi
(`src/lib/telegramAuth.ts`): HMAC, 3 soatdan eski emas, takror maydon yo'q. `initDataUnsafe` ishonchli manba emas ([Telegram](https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app)). PRD NFR shu bilan moslandi.

### 5.6 Xarita (F4, F5)
- Server to'g'ri qavat SVG sini render qiladi va tanlangan zonaga `aria-current` qo'shadi (JS siz ham ishlaydi). Joylar o'lchami `src/lib/floorPlan.ts` da, chizma `views/partials/map-plan.hbs` da. Sahifa Vercel'da faqat 1 daqiqa saqlanadi.
- `public/js/home-map.js`: bosh sahifada do'konlar ostida shu xaritaning o'zi. Xarita sahifasidan foydalanuvchi yaqinlashganda olinadi, shuning uchun u ham ko'pi bilan 1 daqiqalik (`decisions.md`, 2026-12-25). JS siz o'rnida xaritaga havola turadi.
- `views/partials/helper.hbs`, `public/js/helper.js`: har sahifa burchagidagi robotcha. `<details>` ichida beshta tayyor havola (do'konlar, aksiyalar, bankomat va hojatxona yo'li, ish vaqti), AI yo'q.
- Qavat ikki marta chizilgan: keng (`src/lib/floorPlan.ts`) va telefon uchun tik (`src/lib/phonePlan.ts`). Ikkalasi ham sahifada, 40rem dan tor ekranda CSS tik chizmani ko'rsatadi: butun qavat surmasdan ko'rinadi.
- `public/js/map.js`: `@panzoom/panzoom` (pan, pinch, Ctrl + g'ildirak), **± va "boshlang'ich holat" tugmalari**, do'konni sahifani yangilamasdan tanlash. Oddiy holatda bitta barmoq sahifani yuqoriga va pastga suradi; kattalashtirilganda xaritani har tomonga. Do'kongacha yo'l nuqtalari serverda hisoblanadi (`route`, `src/lib/floorPlan.ts`). Tanlangan do'konga o'zi yaqinlashmaydi (`decisions.md`, 2026-12-25). Telefonda tanlangan joy ma'lumoti pastdan chiqadigan kartochkada (`.map-card[data-open]`, `position: sticky`).
- Foydalanuvchi qavatni qo'lda almashtirsa, `store` parametri URL'dan olib tashlanadi (aks holda yangilashda eski tanlov uni avvalgi qavatga qaytaradi); tanlangan zona faqat o'z qavatida ko'rinadi.
- Zonalar `<a>` elementlari: klaviatura bilan tanlanadi, ko'rinadigan fokus, `aria-label` = do'kon nomi. Xarita ostida qavatdagi do'konlar ro'yxati.
- Bo'sh zona kulrang, bosilmaydi.

### 5.7 Statistika (F14, 1.1.0)
1. `public/js/stats.js` hodisalarni yig'adi va 15 soniyada yoki sahifa yopilganda `sendBeacon` bilan yuboradi. Sahifa javobni kutmaydi.
2. `/api/stats`: faqat o'z sahifamizdan (`Origin`), bir manzildan daqiqada 240, jami 1200 ta to'plam (har server nusxasida), 16 KB gacha, faqat ro'yxatdagi hodisalar.
   Bazada yo'q do'kon, kategoriya va aksiya tashlab yuboriladi. Bitta to'plam bitta sonni 20 tadan ko'p oshira olmaydi.
3. `statsService.countEvents`: to'plam raqami va `$inc` bitta tranzaksiyada.
4. Bot: javobdan keyin, `waitUntil` ichida; raqam sifatida Telegram'ning `update_id` si.
5. `statsReport.readStats`: admin sahifasi uchun sonlar va foizlar. Bugun faqat tugagan soatlar solishtiriladi. Oldingi davr bo'sh yoki to'liq
   sanalmagan bo'lsa, foiz `null`.
6. Rad etish: `mm_nostats` cookie (serverdan) yoki `botChats.noStats`. Saytda kalit Qo'llanma sahifasida, botda `/help` ostida. Cookie
   qo'yilguncha yoki brauzer uni rad etsa, `localStorage` dagi `stats:off` belgisi ishlaydi.
7. `/admin/analytics`: davr (bugun, 7, 30 kun, sana oralig'i, 400 kungacha) va kanal. Grafik serverda SVG bo'lib chiziladi (`src/lib/lineChart.ts`),
   chunki panelning CSP qoidasi sahifa ichidagi uslub va begona skriptni taqiqlaydi. Oldingi davrda 20 tadan kam bo'lsa, foiz o'rniga soni yoziladi.
   "Bu brauzerni hisoblama" tugmasi xuddi shu cookie'ni qo'yadi.

Yoqish: `STATS=on`, o'chirish: qiymatni olib tashlab qayta deploy qilish. O'chiq holatda manzil 404, skript sahifada yo'q, kolleksiyalar yaratilmaydi.
Kun o'rtasida o'chirib-yoqilsa, o'sha kunning sonlari chala bo'ladi va foiz buni bilmaydi.

### 5.8 "Siz uchun" (F26, 1.2.0)
1. `public/js/for-you.js` bosh sahifa to'liq ochilgach ikki savolli oynani ko'rsatadi. Matn yozayotgan odamga xalaqit bermaydi, brauzer xotirasi yopiq bo'lsa so'ramaydi.
2. Javob `localStorage` dagi `interests` da turadi: `{aim, categories}` yoki `{skipped: true}`. Bazada va cookie'da yo'q.
3. Bo'lim `/for-you` dan olinadi, javob manzilda ketadi. Bosh sahifa hammaga bitta nusxa bo'lib qoladi, bir xil javob berganlar ham bitta nusxani oladi (1 daqiqa).
   Manzil hosting jurnalida ko'rinishi mumkin, shuning uchun oynada "serverga ismsiz yuboriladi" deb yozilgan.
4. `src/lib/forYou.ts`: 4 ta do'kon, kategoriyalar navbat bilan. "Sovg'a" 2 ta joyni kosmetika va shirinliklarga, "O'rganish" tanlanmagan kategoriyalarga beradi,
   "Chegirmalar" aksiyasi borlarni oldinga qo'yadi. Navbat har kuni suriladi, shunda hamma do'kon ko'rinadi. Yo'lni `planJourney` tuzadi.
5. Javob kelmasa bo'lim chiqmaydi, bosh sahifa avvalgidek ishlaydi. O'chirish: `src/lib/features.ts` dagi `FOR_YOU = false`.
6. Statistikaga faqat birinchi javob tushadi: `n.questions`, `n.questionsSkipped`, `n.questionsAnswered`, `aims.*`, `categories.*.wishes`. O'zgartirish sanalmaydi.

### 5.9 Raqamli kuponlar (F27, 1.5.0)
Barcha qoidalar bitta joyda: `src/services/couponService.ts`. Sayt, bot va kassa faqat shundan so'raydi.
1. **Berish.** Mini App: `POST /api/coupons`. Bot: `/start c_<aksiya>` yoki aksiyalar ro'yxatidagi tugma. Bitta tranzaksiyada: `issued` +1 (limitdan oshmaydi),
   odamning izi, kupon. Qayta bosgan odam o'sha kuponni oladi.
2. **Ko'rsatish.** QR va 4 raqam har 30 soniyada almashadi. Ularni telefonning o'zi `key` dan hisoblaydi (`public/js/coupon-pin.js`), server bilan bir xil. Ochiq turgan
   kupon internetsiz ham ishlaydi. QR: `<sayt>/cashier#<8 belgi><4 raqam>`; `#` dan keyingisi serverga yuborilmaydi.
3. **Kassa.** `check` faqat ko'radi va 10 daqiqalik imzolangan chipta beradi. `redeem` bitta atomik yangilash: holat, do'kon va muddat sharti bilan. Chiptada amal raqami bor,
   shuning uchun aloqa uzilib qayta bosilsa ham bitta amal bo'lib qoladi. Oldingi, hozirgi va keyingi 30 soniyaning raqamlari qabul qilinadi.
4. **Qaytarish.** Kassir o'z amalini 10 daqiqa ichida bir marta, keyin faqat admin. Yozuv `undone` da qoladi.
5. **O'chirish.** `/delete` faol kupon bo'lsa avval so'raydi, keyin uni bekor qiladi, bog'lanish va kalitni o'chiradi. Botni bloklash kuponni bekor qilmaydi.
6. **Limitlar.** Bir odam daqiqasiga 40 so'rov; kassir: 15 daqiqada 30 ta noto'g'ri kod, daqiqada 300 so'rov (o'z raqami bo'yicha); noto'g'ri login: bir manzildan 15 daqiqada 300 ta.
   Login bo'yicha limit yo'q: parolni tizim yaratadi, topib bo'lmaydi, limit esa begona odamga kassirni bloklash imkonini berardi.
7. **Kalit.** `COUPONS=on`; `redeem`: yangi kupon berilmaydi, olinganlari ishlaydi; bo'sh: hammasi yopiq.
8. **Kupon belgilari (1.6.0).** "Siz uchun", xarita va Shopping Journey qaysi do'konda hozir kupon olish mumkinligini ko'rsatadi (`withCoupons`, `storesWithCoupons`).
   `COUPONS=on` bo'lmasa qo'shimcha so'rov ham, belgi ham yo'q. Kupondagi "Yo'lga qo'shish" telefonda saqlangan sayohatga shu do'konni qo'shadi
   (`public/js/journey-saved.js`); 8 ta do'kon to'lgan bo'lsa, oxirgisi tushib qoladi va sahifa buni aytadi.

### 5.10 Aksiyalar analitikasi (F14, F27, 1.6.0)
1. **Ikki manba.** Ko'rish va ochish kunlik yig'indidan (`statDays.promotions`), kuponlar esa o'z yozuvlaridan sanaladi (`couponReport.ts`, faqat o'qiydi).
   Bitta kupon bitta yozuv, shuning uchun ikki marta sanalmaydi, qaytarilgan amal esa sondan o'zi tushadi.
2. **Foydalanish darajasi** = davrda berilganlardan hozirgacha ishlatilgani / davrda berilgani. Yangi davrning darajasi keyin ham o'sadi.
   Grafikda ishlatilgan kupon ishlatilgan kunida turadi.
3. **Voronka.** Statistikani rad etganlarning kuponi jami sonda bor, voronkada yo'q. Bitta kanal tanlansa, foiz yo'q: saytda bosgan odam kuponni botda oladi.
4. **Bot.** Ro'yxatda ko'rsatilgan aksiya "ko'rildi", kupon tugmasi "ochildi". Sayt havolasidan kelgan odam saytda sanalgan, botda qayta sanalmaydi.
5. O'chirilgan aksiya: kuponi bo'lsa o'z nomi bilan, bo'lmasa "O'chirilgan aksiyalar" qatorida qoladi.

### 5.11 QR Navigation (F20, 1.7.0)
1. Nuqtalar: `src/lib/navPoints.ts` (8 ta: raqam, qavat, ikkala chizmadagi joyi). Ular `journeyPlan.ts` to'riga qo'shiladi, yo'lni mavjud Dijkstra topadi. Bazada kolleksiya yo'q.
2. `GET /q/<id>`: raqam ro'yxatda bo'lsa `/<til>/journey?at=<id>` ga, bo'lmasa `at=0` ga yo'naltiradi (sahifa joyni so'raydi). Til brauzerdan, javob keshlanmaydi.
3. `at` (nuqta yoki ochiq do'kon joyi) yo'l boshini belgilaydi, `where=1` joylar ro'yxatini, `where=map` do'konni xaritada ko'rsatishni ochadi. «Bordim» bosilsa `at` olib tashlanadi.
4. `public/js/journey.js`: yangi joy do'konlar va borilganlar ro'yxatini saqlab, faqat qolganiga yo'l so'raydi. Joy `localStorage` ga yozilmaydi, statistikaga yuborilmaydi. Manzil satrida turadi, shuning uchun hosting'ning oddiy so'rov jurnalida ko'rinishi mumkin.
5. `public/js/scan.js` (faqat tugma bosilganda yuklanadi): Telegram skaneri, `BarcodeDetector` yoki `public/vendor/qr-0.7.2`. Koddagi manzil hech qachon ochilmaydi, undan faqat nuqta raqami olinadi.
6. `/admin/qr`, `/admin/qr/print`: kodlar serverda SVG bo'lib chiziladi, PNG brauzerda yasaladi, PDF'ni brauzerning chop etish oynasi beradi. Faqat ko'rish.

7. `/map` dagi «Men shu yerdaman»: bitta tugma, joy xaritada bosiladi yoki skanerlanadi. `at` do'kon (`z-1-03`), xona (`r-1-bank`) yoki nuqta (`1-03`); `pick=<qavat>` joyni ko'rsatish holati; `first=1` avval eskalatorgacha yo'l. Xonalar alohida to'rda, shuning uchun Shopping Journey yo'llari o'zgarmagan.

Yoqish: `QR_NAV=on`. O'chiq holatda sahifalar o'zgarmaydi, `/q/<id>` oddiy xaritani ochadi.

### 5.12 Smart Search 2.0 (F3, 1.8.0 ga rejalangan)
1. **Oddiy qidiruv o'zgarmaydi (5.1).** Hech narsa topilmasagina `smartSearch.ts` ishlaydi: butun matn → qo'shimchalar (`sumkalar`) → sinonimlar (`src/lib/synonyms.ts`)
   → imlo (`src/lib/fuzzy.ts`, Damerau-Levenshtein) → shu tartib har bir so'z uchun. Lug'at hozirgina o'qilgan **faol** do'konlardan tuziladi: bazaga qo'shimcha so'rov yo'q, yashirin do'kon chiqmaydi.
2. **Chegaralar.** 1–3 harf: taxmin yo'q. 4–6 harf: 1 xato, 7+ harf: 2 xato. 4 harfli so'zda va 2 ta xatoda birinchi harf mos bo'lishi shart. 6+ harf va o'xshashlik 0,75 dan yuqori bo'lsa natija darrov ko'rsatiladi,
   aks holda faqat "Balki siz … demoqchidirsiz?" deb so'raladi. 6 tadan ko'p so'zda taxmin qilinmaydi.
3. **Va'da berilmaydi.** So'rovning bir qismi topilsa, faqat o'sha qism so'raladi. "Kimga" so'zlari ("ayollar") yolg'iz o'zi taklif bo'lmaydi, ish vaqti va to'lov haqidagi savollar do'konga olib bormaydi. Eslatmada "mahsulot borligini do'kondan aniqlang" deyiladi.
4. **Bosh sahifa takliflari:** `/api/suggest`, 4 tagacha do'kon va kategoriya. O'z limiti bor (bir manzildan daqiqada 300, xotirada): umumiy Wi-Fi'da yozayotganlar katalog qidiruvining 60 talik limitini yeb qo'ymaydi.
5. **Statistika:** faqat sonlar (`searchesFixed`, `searchesAsked`, `hintsUsed`). Yozilgan matn saqlanmaydi. So'ralgan qidiruv "natijasiz" hisoblanadi, bosh sahifadagi yozish sanalmaydi.
6. **Kalit:** `SMART_SEARCH=on`. Bo'sh bo'lsa sayt, API va bot avvalgidek, `/api/suggest` 404.

---

## 6. Texnik tanlovlar va audit natijalari

Batafsil: `docs/decisions.md`. Bu yerda faqat qisqa sabab.

| Tanlov | Nega | Muqobil |
|---|---|---|
| Qatlamlar: routes → controllers → services → models | Bot va sayt bir xil service'ni chaqiradi | Logika route ichida: bot uchun takror |
| Til URL'da, bitta router ikki marta ulanadi | SEO; Express 5 da regex yo'l yo'q | Cookie: Google bitta tilni ko'radi |
| **Server xotirasida kesh yo'q** (xaridor sahifalarini 2026-12-24 dan Vercel CDN saqlaydi: 60 s + 1 kun, `src/middleware/pageCache.ts`) | Vercel bir nechta nusxa ishga tushirishi mumkin, bir nusxa keshini tozalash boshqasiga ta'sir qilmaydi; 24 do'kon uchun Atlas'ning 100 op/s limiti yetadi | 60 s kesh (avvalgi reja): admin o'zgarishi 60 s gacha turli joyda turlicha |
| **Kontent + audit bitta tranzaksiyada** | "O'zgarish bor, logi yo'q" holati bo'lmaydi | Ketma-ket ikki yozuv: o'rtada uzilish logsiz o'zgarish qoldiradi |
| **Qavatlar repodan, F11 toraytirilgan** (#18) | Yangi qavat = yangi chizma, admin formasi buni qila olmaydi | Shablondan qavat yaratish: 2 shablon ham band, funksiya bo'sh ishlaydi |
| **Partial unique index `{floorId, zoneId}`** | Ikki bir vaqtdagi so'rovda ham zona bitta do'konda | Faqat kodda "bo'shmi?" tekshiruvi: poyga holatida ikkalasi o'tadi |
| **`@panzoom/panzoom`** | Pinch-zoom o'zida bor; `svg-pan-zoom` da pinch uchun Hammer.js qo'shish kerak ([README](https://github.com/bumbu/svg-pan-zoom#custom-events-support)) | `svg-pan-zoom` + Hammer.js: ikki kutubxona |
| CSRF: sessiyaga bog'langan HMAC token + SameSite + Origin | OWASP: token asosiy, SameSite qo'shimcha [S52] | Faqat SameSite |
| Login'da CSRF token yo'q, faqat `Origin` | "Login CSRF" hujumida hujumchi qurbonni **o'z** akkauntiga kiritadi; bizda yagona admin akkaunti, hujumchida akkaunt yo'q | Kirishdan oldingi token: foydasiz murakkablik |
| `sessionVersion` | Logout va admin bloklash darhol ishlaydi, 1 ta qo'shimcha o'qish | JWT ni 8 soat ishonchli deb qoldirish |
| **Global `sanitizeFilter` yoqilmaydi** | U server yaratgan `{ $lte: now }` ni ham `$eq` ga o'rab buzadi ([Mongoose](https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.sanitizeFilter())); o'rniga `zod` query qiymatlarini faqat string qiladi, filtrlarni server o'zi quradi | Yoqib, har joyda `trusted()`: xato qilish oson |
| `update_id` saqlanmaydi | Handler'lar idempotent: kontentni faqat o'qiydi, `botChats` ga yozish takrorlansa zarar qilmaydi | Har update'ni bazada belgilash: ortiqcha yozuv |
| Kirish nuqtasi `src/app.ts` (`export default app`) | Vercel uni avtomatik topadi; lokal ishga tushirish `src/dev.ts` da (Vercel qidiradigan ro'yxatda yo'q, chalkashlik bo'lmaydi) ([Vercel Express](https://vercel.com/docs/frameworks/backend/express)) | `api/index.ts` + rewrite: qo'shimcha sozlama |
| Rasm serverga, keyin Blob (≤ 2 MB) | Oddiy forma, 4.5 MB chegaradan past | Brauzerdan to'g'ridan-to'g'ri Blob |

---

## 7. Xavfsizlik

| Xavf | Chora | Qayerda |
|---|---|---|
| Parol o'g'irlanishi | Argon2id; parol hech qayerda logga yozilmaydi | `authService` |
| Parolni tanlab topish | Email bo'yicha 5/15 daqiqa, IP bo'yicha 20/15 daqiqa, bir xil xato matni | `POST /admin/login` |
| O'g'irlangan cookie | `httpOnly`, `Secure`, `SameSite=Strict`, `Path=/admin`, 8 soat, `sessionVersion` | `requireAdmin` |
| XSS | Handlebars `{{ }}` escape; `{{{ }}}` faqat repodagi SVG partial uchun; `helmet` CSP: `script-src 'self' https://telegram.org` va sahifadagi ikki skriptning xeshi, `img-src 'self' data:` (Blob ishlatilsa domeni qo'shiladi), `frame-ancestors` faqat o'zimiz va `web.telegram.org` | `middleware/shopperHeaders.ts` |
| CSRF | Token `HMAC(CSRF_SECRET, jti)` har admin POST formasida (tahrir, o'chirish, logout, upload); boshqa sessiya tokeni 403 | `middleware/csrf.ts` |
| NoSQL injection | `zod`: query qiymatlari faqat string; filtrlar server tomonda quriladi; `strictQuery` | `validators/` |
| Soxta Telegram update | `secret_token` sarlavhasi | `/bot/webhook` |
| Zararli fayl | Rasm haqiqatan ochiladi (`sharp`), o'lcham ≤ 4000 px, 1 fayl ≤ 2 MB, nomni server beradi, avval auth/Origin | `uploadService` |
| Begona havolalar | Telefon E.164; Telegram → `https://t.me/...`; xarita va rasm URL'lari ruxsat etilgan domenlardan | `validators/` |
| Ochiq endpoint'lar | `/api/search` va matnli katalog qidiruvi birgalikda: IP bo'yicha 60/daqiqa, keyin 429 va `Retry-After`; umumiy hisoblagich ishlamasa har server nusxasi xotirada sanaydi. Barcha sahifalar va `/health`: IP bo'yicha 300/daqiqa, xotirada; bot webhook'i bundan mustasno | `middleware/rateLimit.ts` |
| Kuponni ikki marta ishlatish | Bitta shartli yangilash, amal raqami | `couponService.redeemCoupon` |
| Skrinshot, kodni topish | Har 30 soniyada yangi raqamlar; 15 daqiqada 30 ta xato urinish | `couponCode.ts`, `rateLimit.ts` |
| Soxta Telegram kimligi | `initData` imzosi va yoshi, sarlavhada yuboriladi | `telegramAuth.ts` |
| Kassir boshqa do'konda yoki adminda | Do'kon sessiyadan olinadi; alohida jadval, cookie va token turi (`aud`) | `cashierService.ts` |
| Baza tarmoqda ochiq | 9-bo'lim | Atlas |
| Sirlar repoga tushishi | `.env`, `.env.example` bo'sh; `security_check.py` hook; sirlar xato matniga, logga va ai-log'ga yozilmaydi | ildiz |

**Mustaqil review (AGENTS.md 7):** Stage 1 da webhook birinchi marta internetga chiqishidan oldin (qisqa), Stage 4 da auth,
CSRF va upload, Stage 5 da bot handler'lari. Topilganlar `docs/lessons.md` ga.

### Muhit o'zgaruvchilari
| O'zgaruvchi | Kim uchun | Yo'q bo'lsa |
|---|---|---|
| `MONGODB_URI` | Ilova | Ilova ishga tushmaydi (`/health` `db: down`) |
| `JWT_SECRET`, `CSRF_SECRET` | Admin | Admin yopiq qoladi, xaridor sahifalari ishlaydi |
| `PUBLIC_BASE_URL` | Bot, Mini App, sitemap | Bot tugmalari yaratilmaydi |
| `BOT_TOKEN`, `BOT_WEBHOOK_SECRET` | Bot | `/bot/webhook` 503 |
| `STATS` | Statistika (`on`) | Hech narsa sanalmaydi |
| `SMART_SEARCH` | Qidiruv yordami (`on`) | Qidiruv 1.7.0 dagidek |
| `QR_NAV` | QR Navigation (`on`) | Tugmalar yo'q, `/q/<id>` oddiy xaritani ochadi |
| `COUPONS`, `COUPON_SECRET` | Kuponlar (`on`, `redeem`); 32+ belgili sir | Kuponlar yopiq, kolleksiyalar yaratilmaydi |
| `BLOB_READ_WRITE_TOKEN` | Rasm yuklash | Yuklash o'chiq, qolgan admin ishlaydi |
| `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD` | Faqat `seed:admin` skripti | Faqat shu skript to'xtaydi |

Uchta alohida baza: **test** (`mongodb-memory-server`, avtomatik), **lokal demo** (`mohirmall_dev`), **jonli demo** (`mohirmall`).
Testlar haqiqiy Telegram'ga xabar yubormaydi va jonli bazaga yozmaydi.

---

## 8. Papkalar tuzilmasi

```text
mall-portal-telegram/
├── src/
│   ├── app.ts                # Express ilovasi, export default app (Vercel kirish nuqtasi)
│   ├── dev.ts                # Faqat lokal: app.listen(3000)
│   ├── config/env.ts         # zod: har imkoniyat o'z o'zgaruvchilarini tekshiradi
│   ├── db.ts                 # Ulanish: bitta va'da (promise) qayta ishlatiladi, xatoda tozalanadi, 5 s timeout
│   ├── models/  services/  controllers/  routes/  middleware/  validators/
│   ├── lib/normalize.ts      # simplify() va normalize(): sof funksiyalar
│   ├── lib/tashkentTime.ts   # Toshkent kunlari ↔ UTC
│   ├── bot/                  # grammY
│   ├── i18n/                 # uz.json, ru.json
│   └── lib/inlineScripts.ts  # views/inline/ dagi ikki skript va ularning CSP xeshlari
├── views/  layouts/  partials/floors/floor-1.hbs, floor-2.hbs  public/  admin/
├── public/                   # css/, js/search.js, js/telegram.js (Mini App), fonts/, img/photos/, img/icons.svg (img/demo/ eski, jonli baza yangilangach o'chiriladi)
├── scripts/                  # seed.ts, seed-admin.ts, set-webhook.ts, search-reindex.ts, demo-pictures.ts (+ shablon skriptlari)
├── tests/                    # unit/, integration/, fixtures/map-zones.ts
├── .github/workflows/test.yml
└── vercel.json               # includeFiles: views/**, src/i18n/**, VERSION
```

`process.cwd()` faylni topishga yordam beradi, lekin uni deploy paketiga qo'shmaydi. Shuning uchun `vercel.json` da
`includeFiles` va Stage 1 da jonli serverdan sahifa, CSS va JS ni alohida so'rab tekshirish
([Vercel: files in functions](https://vercel.com/kb/guide/how-can-i-use-files-in-serverless-functions)).

**Ulanish uzilsa:** birinchi ulanish xatosidan keyin saqlangan va'da tozalanadi, keyingi so'rov qayta urinadi
(`serverSelectionTimeoutMS: 5000`). Baza ishlamasa sahifa "Xizmat vaqtincha ishlamayapti" (503) ko'rsatadi, "Do'kon topilmadi" emas.

---

## 9. Deploy, tarmoq va reliz tartibi

### 9.1 Atlas tarmoq ruxsati
Vercel funksiyalari o'zgaruvchan IP manzillardan chiqadi va Vercel ular ro'yxatini e'lon qilmaydi. Doimiy IP (Static IPs) faqat
Pro va Enterprise rejalarida, loyiha uchun oyiga $100 ([Vercel Static IPs](https://vercel.com/docs/networking/static-ips)).
Atlas'ning o'zining Vercel integratsiyasi ham shu sababli `0.0.0.0/0` qo'shadi
([MongoDB: Integrate with Vercel](https://mongodb.com/docs/atlas/reference/partner-integrations/vercel)).

**Qaror (bepul demo uchun, vaqtinchalik):** `0.0.0.0/0` ruxsat etiladi. Bu doimiy xavfsiz sozlama emas, shuning uchun himoya boshqa qatlamlarda:
- alohida Atlas loyihasi, ichida faqat demo ma'lumot;
- alohida DB foydalanuvchi, huquqi faqat `mohirmall` bazasida `readWrite` (Atlas integratsiyasidagi `readWriteAnyDatabase` emas);
- 32+ belgili tasodifiy parol, faqat Vercel env va lokal `.env` da; TLS (Atlas'da majburiy);
- lokal (`mohirmall_dev`) va jonli (`mohirmall`) bazalar uchun **alohida** foydalanuvchilar, har biri faqat o'z bazasiga huquqli; Atlas'ning tayyor Vercel integratsiyasi keng huquqli (`readWriteAnyDatabase`) foydalanuvchi yaratishi mumkin, uni ishlatmaymiz va Stage 1 da qaysi hisob ulanganini tekshiramiz;
- haqiqiy mijozga topshirishda Static IP yoki boshqa hosting qayta ko'riladi.

Audit "bazani hammaga ochmang" deydi; to'g'ri, lekin Hobby'da bepul muqobil yo'q. Biz buni ochiq yozib, xavfni boshqa usullar bilan kamaytiramiz.

### 9.2 Testlar deploy'ni qanday to'xtatadi
- **GitHub Actions** (`test.yml`): `npm ci` → `typecheck` → `test` (unit + integratsion, `MongoMemoryReplSet` bilan, chunki
  tranzaksiya oddiy yakka serverda ishlamaydi). MongoDB binary birinchi marta yuklab olinadi va CI keshida saqlanadi
  (avvalgi "internet shart emas" degan gap noto'g'ri edi) ([mongodb-memory-server](https://github.com/typegoose/mongodb-memory-server)).
- **Vercel Deployment Checks**: production deploy GitHub'dagi `test` tekshiruvi o'tmaguncha domenga ulanmaydi
  ([Vercel Deployment Checks](https://vercel.com/docs/deployment-checks)). Dasturchi rasmiy ma'lumotga ko'ra bu GitHub'ga ulangan
  barcha loyihalarda mavjud deb ma'lum qildi; men olgan hujjat sahifasida reja cheklovi yozilmagan. Baribir Stage 1 da amalda tekshiriladi.
- **Zaxira yo'l** (agar Deployment Checks ishlamasa): Vercel'da production domenlarini **avtomatik ulash o'chiriladi**; yangi deploy yaratiladi, lekin
  asosiy domenga faqat GitHub Actions'dagi majburiy testlar o'sha commit uchun yashil bo'lgandan keyin qo'lda "Promote" qilinadi
  ([Vercel promoting](https://vercel.com/docs/deployments/promoting-a-deployment)). Shunda testdan o'tmagan versiya asosiy domenga hech qachon chiqmaydi.
  (Faqat teg qo'yishni kechiktirish yetarli emas: sayt baribir yangilanib ketardi.) Bu `decisions.md` ga yoziladi.
- **Stage 1 da isbot:** avval ishlaydigan versiya chiqariladi; keyin bitta majburiy test ataylab yiqitiladi; asosiy URL oldingi versiyani
  ko'rsatishi kerak. Testni tiklab, chiqqan deploy'ning Git commit identifikatori Vercel panelidagi bilan solishtiriladi: `/health` javobidagi
  `commit` (`VERCEL_GIT_COMMIT_SHA`) bilan; faqat `version: 0.1.0` ga tayanilmaydi, chunki bir nechta commitda shu raqam bo'lishi mumkin.

### 9.3 Reliz tartibi (har stage oxirida)
VERSION va CHANGELOG → testlar va hujjatlar → dasturchi tasdig'i → commit va push → Vercel deploy (Deployment Checks) →
jonli `/health` aynan shu versiyani qaytaradi va qo'lda sinov → **o'sha commitga** `git tag -a vX.Y.Z` → `git push --tags`.

### 9.4 Rollback
Vercel Hobby faqat **bevosita oldingi** production deploy'ga qaytara oladi. Rollback kodni qaytaradi, lekin Atlas ma'lumotini,
Blob rasmlarini, env o'zgaruvchilarini va Telegram webhook sozlamasini qaytarmaydi; rollback'dan keyin yangi push avtomatik
chiqmaydi, "Promote" bilan tiklanadi ([Vercel Instant Rollback](https://vercel.com/docs/instant-rollback)).
Shuning uchun xavfli o'zgarishdan oldin `mongodump` bilan bazadan nusxa olinadi va demo ma'lumotni `npm run seed` qayta tiklaydi.
To'liq qadamlar Stage 1 da `docs/DEPLOY.md` da.

### 9.5 Seed (demo ma'lumot)
- Barqaror kalitlar bo'yicha **upsert**: qayta ishga tushirilganda nusxa yaratmaydi; mavjud yozuvni **o'zgartirmaydi**
  (`$setOnInsert`), shuning uchun admin tahriri saqlanadi; hech narsani o'chirmaydi.
- Kalitlar: `slug` (kategoriya, do'kon), `number` (qavat), o'zgarmas `_id` (demo aksiya); `mallSettings` faqat bitta ham yozuv bo'lmasa qo'shiladi.
- Aksiya sanalari seed ishga tushgan kunga nisbatan (masalan, bugundan −3 / +30 kun), bittasi tugagan, bittasi boshlanmagan.
- Deploy seed'ni ishga tushirmaydi va bazani tozalamaydi; **jonli bazada seed avtomatik ishlamaydi**, faqat qo'lda. Seed faqat yetishmagan yozuvlarni qo'shadi: admin o'chirgan do'kon qayta paydo bo'lishi yoki uning joyi band bo'lishi mumkin, shuning uchun jonli bazada seed ishga tushirishdan oldin `mongodump` nusxasi olinadi.
- Tiklash (`mongorestore` yoki seed) Stage 1 da sinab ko'riladi va `docs/DEPLOY.md` ga yoziladi.
- Seed `normalize()` dan foydalanib `searchText` va `searchKey` ni o'zi hisoblaydi (yangi bazada ham bir xil qoida).

---

## 10. Test strategiyasi

| Nima | Qanday | Nimani himoya qiladi |
|---|---|---|
| `normalize()`, `simplify()` | Jadval: do'kon / doʻkon / do‘kon / dokon / дўкон / dökon / dõkon; sharf / şarf / шарф; ç/ch, ğ/g'; katta harf; NFC va NFD; ruscha nom | F3 |
| Qidiruv tartibi va filtrlar | Daraja tartibi (5.1): "Nur" so'rovida "Nur" do'koni "Nuron" dan oldin; aynan mos birinchi, takror yo'q; `floor=2` + "sharf" 1-qavatni qaytarmaydi; tahrirdan keyin yangi nom topiladi | F2, F3 |
| Faol aksiya | 3.6 dagi jadval, soat aniq qiymatga qo'yiladi | F8 |
| Xarita | `tests/fixtures/map-zones.ts` dagi **qo'lda yozilgan** 24 juftlik (do'kon → qavat, zona); har sahifada aynan bitta belgilangan zona (`aria-current`); noma'lum do'konda hech biri | F5 |
| Seed | Ikki marta: 24 do'kon, 6 kategoriya, 2 qavat; tahrirlangan nom saqlanadi; yangi bazada `searchKey` bir xil qoida bilan | Ma'lumot yaxlitligi |
| Tranzaksiya (Atlas, Stage 1) | Alohida Atlas sinov bazasida demo do'kon telefoni va sinov jurnali bitta tranzaksiyada: 1-urinish ikkalasini saqlaydi; 2-urinishda jurnal ataylab yiqitiladi → telefon avvalgidek, ortiqcha jurnal yozuvi yo'q | F17 |
| `/health` | Baza bor: 200 `db: ok`; baza uzilgan: 503 `db: down`; tiklanganda 200 | Ishga tushirish |
| Do'kon almashtirish | Do'kon faolsizlantiriladi, uning zonasiga boshqa do'kon qo'yiladi; avvalgisini qayta yoqish yangi joy talab qiladi; 25-do'kon bo'sh zonaga qo'shiladi | F11 |
| Zona bandligi | Bir vaqtda ikki so'rov bitta zonaga: bittasi o'tadi, biri "band" | Partial index |
| Admin | Loginsiz 302; CSRF siz 403; boshqa sessiya tokeni 403; 6-xato urinish 429; logout'dan keyin eski cookie 401 | Xavfsizlik |
| Audit tranzaksiyasi | Audit yozuvini ataylab yiqitish → do'konning eski telefoni saqlanadi; muvaffaqiyatda bitta audit yozuvi | F17 |
| F12 | Admin telefonni o'zgartiradi → sayt, bot handler va Mini App sahifasi yangi raqamni beradi | F12 |
| Upload | PNG nomli matn fayl rad etiladi; 2 MB+ rad etiladi | Xavfsizlik |
| Webhook | Secret'siz 401, to'g'ri secret 200 | Bot |
| Bot ma'lumoti | `botChats` da TTL indeks 180 kun bilan mavjud; `/delete` yozuvni o'chiradi; `lastActiveAt` 24 soatdan kam bo'lsa yozilmaydi; ism va xabar matni hech qachon yozilmaydi | PRD A12 |
| Telegram | Qo'lda, haqiqiy telefonda (STAGES checklist) | PRD 2 |

---

## 11. Manbalar (Planning)

RESEARCH.md S1–S51 ga qo'shimcha, hammasi 2026-12-20 da tekshirildi:
- [S52] [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [S53] [npm: @node-rs/argon2](https://www.npmjs.com/package/@node-rs/argon2) (v2.0.2, node-gyp kerak emas, standart Argon2id)
- [S54] [Vitest releases](https://releases.sh/vitest.md) (barqaror v5.1.2, 2026-11-25)
- [S55] [Vercel: Express](https://vercel.com/docs/frameworks/backend/express) (kirish fayllari ro'yxati, `public/`, bitta funksiya)
- [S56] [Atlas Free cluster limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) (3 nodali replica set, 100 op/s, 500 ulanish)
- [S57] [Vercel Static IPs](https://vercel.com/docs/networking/static-ips) (faqat Pro/Enterprise, $100/oy)
- [S58] [MongoDB: Integrate with Vercel](https://mongodb.com/docs/atlas/reference/partner-integrations/vercel) (0.0.0.0/0 sababi)
- [S59] [Vercel Deployment Checks](https://vercel.com/docs/deployment-checks)
- [S60] [Vercel Instant Rollback](https://vercel.com/docs/instant-rollback) (Hobby: faqat oldingi deploy)
- [S61] [Mongoose sanitizeFilter](https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.sanitizeFilter())
- [S62] [svg-pan-zoom README](https://github.com/bumbu/svg-pan-zoom#custom-events-support) (pinch uchun Hammer.js) va [@panzoom/panzoom](https://github.com/timmywil/panzoom) (pinch o'zida, MIT)
- [S63] [MongoDB partial indexes](https://www.mongodb.com/docs/manual/core/index-partial/)

## 12. Atamalar

| Atama | Ma'nosi |
|---|---|
| Tranzaksiya | Bir nechta yozuv "hammasi yoki hech biri" tarzida saqlanadi |
| Partial (qisman) indeks | Faqat shartga mos yozuvlarga qo'llanadigan indeks (bu yerda faqat faol do'konlar) |
| Idempotent | Bir amalni ikki marta bajarish natijani o'zgartirmaydi |
| Upsert | Bo'lsa yangilash, bo'lmasa qo'shish |
| Deployment Checks | Testlar o'tmaguncha yangi versiyani asosiy domenga ulamaslik |
| Magic bytes | Fayl boshidagi formatni bildiruvchi baytlar (fayl nomidan ishonchliroq) |
| Session version | Admin chiqqanda oshiriladigan son; eski tokenlar shu bilan bekor bo'ladi |
| Debounce | Yozish to'xtaguncha biroz kutib, keyin so'rov yuborish |
