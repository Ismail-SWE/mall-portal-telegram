# Research

> Faza 2. Har bir fakt manba havolasi va tekshirilgan sana bilan. Faktlar va fikrlar alohida.
> Manbalar ro'yxati oxirida; matndagi [S1], [S2]... shu ro'yxatga ishora qiladi.

- **Sana:** 2026-12-20
- **Kim:** Claude (AI), dasturchi bilan birga; **holat:** dasturchi tasdiqlagan (2026-12-20)
- **Asos:** `docs/PRD.md` v0.1 (9-bo'lim savollari), TZ 5-bo'lim (stack faqat taklif)
- **Qanday qidirildi:** rasmiy hujjatlar birinchi (core.telegram.org, vercel.com/docs, neon.com/docs, render.com/docs, gov.uz),
  keyin yangilik saytlari (gazeta.uz, uzdaily.uz), oxirida bloglar. Bloglar faqat rasmiy manba bo'lmaganda ishlatildi.
  Narx va limitlar har oy o'zgaradi: 3-bo'limdagi raqamlar 2026-12-20 holatida.

---

## 0. Asosiy topilma (diqqat!)

**Turk-uslubidagi harflar (ş, ç, ğ, ö) endi rasmiy o'zbek alifbosi.**

- Rasmiy manba: **O'RQ-1184-son Qonun, 21.10.2026** ("Lotin yozuviga asoslangan o'zbek alifbosini joriy etish to'g'risida"gi Qonunga o'zgartirish) [S42]. Qonunchilik palatasi 2026-07-07 da qabul qilgan, Senat 2026-09-10 da ma'qullagan; alifbo 28 harf va 1 belgi (tutuq belgisi ʼ); harflar orasida Ş ş, Ç ç, Ö ö, Ğ ğ [S42]. Prezident imzosi haqida yangilik ham bor [S10].
  Sh → **Ş**, Ch → **Ç**, Oʻ → **Ö**, Gʻ → **Ğ**; Ng alohida harf emas; 28 harf + 1 apostrof [S9][S10].
- Qonun **2027-yil 22-aprelda** kuchga kiradi (rasmiy e'londan 6 oy keyin, 4-modda) [S42][S8]. Eski harflar bilan berilgan hujjatlar, pul va qimmatli qog'ozlar amalda qoladi; lavhalar va yozuvlar yaroqsiz bo'lguncha yoki dastur muddatigacha ishlatilishi mumkin (2-modda); Vazirlar Mahkamasi 2 oy ichida amalga oshirish dasturini tasdiqlaydi (3-modda) [S42]. Ya'ni aniq yakuniy muddat yo'q: eski va yangi yozuv uzoq vaqt aralash yuradi.
- Demak, 2027-yildan keyin do'kon nomlari va foydalanuvchilar yozuvi aralash bo'ladi (eski lotin, yangi lotin, kirill).
  Dasturchining Faza 1 dagi talabi (ş=sh, ç=ch, ğ=g', ö=o') rasmiy islohotga **to'liq mos keladi**.
- **õ** rasmiy alifboda yo'q (2023-yilgi olimlar taklifida bo'lgan, qabul qilinmagan [S11]); lekin adashib yozilishi mumkin,
  shuning uchun ö bilan bir xil hisoblash zararsiz.
- `decisions.md` dagi "the reform's exact letters are checked in Research" taxmini shu bilan yopiladi.

---

## 1. O'xshash loyihalar

| Loyiha | Havola | Nimasi yaxshi | Nimasi yomon / bizga saboq |
|---|---|---|---|
| Tashkent City Mall sayti | [tcmall.uz][S14] | RU/EN/UZ til almashtirgich, qidiruv, 5 ta kategoriya (shopping, ovqat, ko'ngilochar, xizmat, tashrif), alohida "sxema" sahifasi [S14]; 160 do'kon va 45 ovqatlanish joyi ro'yxati [S15] | Bosh sahifada aksiyalar va qavat filtri ko'rinmadi [S14]; ba'zi bo'limlar "Loading..." holatida qoladi |
| Samarqand Darvoza (Toshkent) | [afisha.uz][S16], [occupi][S17] | Instagram va Telegram kanali bor [S16] | 6 qavat, ~100 do'kon [S17], lekin rasmiy sayt, katalog va xarita topilmadi [S16]. Aynan biz hal qiladigan muammo: ma'lumot tarqoq |
| Westfield ilovasi (Avstraliya) | [westfield.com.au][S18] | Katalog yoki xaritadan do'konni tanlab, "Directions" bilan yo'l ko'rsatish; lift/pandus marshrutlari [S18] | Yo'l ko'rsatish faqat mobil ilovada [S18]; bunday navigatsiya MVP hajmidan katta (QR navigatsiya bizda P2) |
| Mappedin (SaaS; Simon, Klépierre mijozlari) | [mappedin.com][S19] | 3D ko'p qavatli xarita; CMS: ijarachi ma'lumoti, ish vaqti, aksiyalar bitta joydan hamma ekranga; 40+ til [S19] | Narx sahifada yo'q, sotuv bo'limi orqali [S19]; vendorga bog'lanib qolish; portfolio uchun o'zimiz qurganimiz ko'proq o'rgatadi |
| Codrops "Interactive 3D Mall Map" | [tympanus.net][S20] | Har qavat alohida inline SVG; ro'yxatdan do'kon tanlansa, qavat ochiladi va pin chiqadi (bizning F5 ning aynan o'zi) [S20] | Muallifning o'zi "eksperimental proof of concept" deydi [S20]; 3D effekt bizga kerak emas |
| The Dubai Mall (Dubay) | [thedubaimall.com][S30] | Premium ohang ("Redefining luxury"); kategoriyalar (Fashion: erkaklar/ayollar/bolalar, Beauty, Electronics, Home, Toys, "New Stores"); qidiruvda All / Shop / Offers / Events filtrlari; aksiya va tadbirlar alohida bo'lim; arab + ingliz va b. tillar [S30]; ilovada "indoor GPS" kabi yo'l ko'rsatish [S31] | Juda ko'p bo'lim va brend havolalari: bizning 12 do'konlik demo uchun ortiqcha. Dasturchi taklifi: ovozli xabardagi "kechki chiroqlar" premium uslubi uchun vizual namuna (dizayn bosqichida skrinshotlar bilan o'rganiladi; matnli tekshiruv vizual uslubni ko'rsatmaydi) |
| Mall of America (AQSh) | [mallofamerica.com][S32] | Katalogda **List / Map** almashtirgich; "Categories" filtri va Shopping/Dining/Attractions tanlovi; A–Z indeksi; har do'kon kartochkasida nom, kategoriya, joylashuv va xarita bloki [S32][S33] | Qavat (level) filtri ko'rinmadi [S33]; parkovka va attraksionlar bizga kerak emas |
| Chadstone (Melburn, Avstraliya) | [chadstone.com.au][S34] | 5 qavatli interaktiv xarita, 550+ do'kon; do'kon nomi bo'yicha qidiruv, qavat bo'yicha ko'rish, eng yaqin parkovka kirishiga yo'nalish; ijarachi o'zgarishlari xaritada real vaqtda yangilanadi [S35] | Xarita Mappedin (pullik SaaS) asosida qurilgan [S35]; o'zimiz qursak, qavat almashtirish va do'kon qidiruvini oddiyroq shaklda takrorlaymiz |
| Telegram Mini App namunalari (tma-cafe va b.) | [TON docs][S21], [tma-cafe][S22] | Telegram ichida to'liq veb-ilova: katalog, kartochka, tema ranglari | Savdo markazi uchun tayyor Mini App topilmadi; namunalar asosan do'kon/kafe |

**Dasturchi tavsiyasi bilan qo'shilgan 3 ta sayt (2026-12-20) dan olinadigan g'oyalar (fikr):**
- Mall of America: katalog sahifasida **Ro'yxat / Xarita** almashtirgich (bizning F2 + F4 ni bir sahifada bog'laydi) va kategoriya filtri.
- Chadstone: qidiruv to'g'ridan-to'g'ri xarita ustida, qavat bo'yicha ko'rish (bizning F4–F5).
- Dubai Mall: premium vizual uslub, aksiyalar/tadbirlar alohida bo'lim, qidiruvda tur bo'yicha filtr (Do'konlar / Aksiyalar).
- Uchalasida ham yo'l ko'rsatish (wayfinding) mobil ilova yoki SaaS orqali; bu bizda P2 (QR navigatsiya).

**Xulosa (fikr):** Toshkentdagi savdo markazlaridan kamida bittasida katalog bor, lekin "do'kon → xaritada to'g'ri qavat" bog'lanishi,
yozuvdan mustaqil qidiruv va Telegram ichidagi Mini App birga uchramadi. Bu portfolio uchun farqlovchi nuqta.

---

## 2. Qiyin qismlar va ularni hal qilish usullari

### 2.1 Bitta adaptiv portalni Telegram Mini App sifatida ishlatish

**Faktlar** [S1][S2]:
- Mini App oddiy veb-sahifa; `telegram-web-app.js` skripti `<head>` da ulansa, `window.Telegram.WebApp` paydo bo'ladi [S1].
- Ochish yo'llari: bot profilidagi "Main Mini App", menyu tugmasi (BotFather yoki `setChatMenuButton`), inline/klaviatura tugmasi,
  to'g'ridan-to'g'ri havola `t.me/<bot>/<app>?startapp=...` [S1]. `startapp` orqali masalan do'kon ID sini berib, kerakli sahifani ochish mumkin.
- Tema ranglari CSS o'zgaruvchilar sifatida keladi (`var(--tg-theme-bg-color)` va b.), `colorScheme` light/dark;
  `safeAreaInset` / `contentSafeAreaInset` telefon chekkalari uchun; `BackButton` sarlavhada [S1].
- `initDataUnsafe` ga ishonib bo'lmaydi; serverda `initData` tekshiriladi: `WebAppData` kaliti va bot tokeni bilan HMAC-SHA256,
  natija `hash` bilan solishtiriladi; `auth_date` eski bo'lsa rad etish tavsiya qilinadi [S1][S2].
  Bot tokenisiz uchinchi tomon tekshiruvi ham bor (Ed25519 `signature`) [S2].
- `openLink` tashqi brauzerni ochadi, `openTelegramLink` Telegram havolasini (masalan do'konning Telegram'i) [S1].

**Fikr:** alohida Mini App yozish shart emas. Bitta adaptiv sayt yetadi; Telegram ichida ochilganini aniqlab
(`initData` bor-yo'qligi), u yerda tema ranglari, BackButton va safe-area qo'shiladi. Xaridor ma'lumotlari ochiq (do'konlar, aksiyalar),
shuning uchun MVP da `initData` faqat foydalanuvchiga bog'liq so'rovlarda (P1 analitika yoki ijarachi kabineti) kerak bo'ladi;
qaysi endpoint uni ishlatsa, tekshiruv o'sha kod bilan birga yoziladi. Haqiqiy telefonda sinov uchun HTTPS URL **birinchi kunlardayoq** kerak.

### 2.2 SVG qavat xaritasi

| Usul | Qanday | Afzallik | Kamchilik | Manba |
|---|---|---|---|---|
| A. Inline SVG + zoom kutubxonasi | Har qavat SVG fayl; har do'kon zonasi `<path id="...">`; zoom uchun `react-zoom-pan-pinch` (MIT, mobil gestlar) yoki `svg-pan-zoom` (BSD-2, touch pan bor, pinch uchun qo'shimcha handler kerak) | Har zona DOM elementi: bosish, rang berish, CSS bilan belgilash oson; fayl kichik | Zonalarni qo'lda chizish | [S20][S23][S24] |
| B. Leaflet `CRS.Simple` | Reja rasmi "xarita" sifatida, zonalar poligon | Tayyor zoom/pan, mobil'da yaxshi | Geografik xarita uchun mo'ljallangan kutubxona, bizga ortiqcha | [S25] |
| C. Mappedin kabi SaaS | Tayyor 3D xarita va CMS | Eng chiroyli natija, yo'l ko'rsatish | Pullik, vendor lock-in, o'rganish qiymati past | [S19] |
| D. Canvas (o'zimiz chizamiz) | `<canvas>` ga chizish | Juda ko'p zona bo'lsa tez | Bosishni aniqlash, accessibility hammasi qo'lda | fikr |

TZ ham "qavat rejasidan SVG poligonlar, har zona `store_id` bilan bog'lanadi" deydi (TZ 5-bo'lim).

**Fikr:** A usuli. 2 qavat va 12 do'kon uchun SVG ni Figma yoki Inkscape da chizib, har zonaga `id` beriladi;
bazada do'kon ↔ `zone_id` bog'lanadi. Admin do'konning zonasini ro'yxatdan tanlaydi (zonani brauzerda chizish P2).
Zoom kutubxonasini Planning'da Next.js versiyasiga mosligi bo'yicha tekshirib tanlaymiz.

### 2.3 Qidiruvni normallashtirish

**Faktlar:**
- Kirill → lotin (1995 imlosi): ў→oʻ, ғ→gʻ, қ→q, ҳ→h, ш→sh, ч→ch, ё→yo, ю→yu, я→ya; **е** so'z boshida va unlidan keyin **ye**, aks holda e;
  **ц** unlidan keyin ts, aks holda s; ь tushib qoladi; ъ → ʼ (tutuq belgisi) [S12].
- Apostroflar: oʻ/gʻ uchun to'g'ri belgi **ʻ (U+02BB)**, tutuq belgisi **ʼ (U+02BC)**; lekin ko'p saytlar, hatto davlat saytlari ham
  ‘ (U+2018), ’ (U+2019) yoki oddiy ' ishlatadi [S12]. Demak, bitta so'z kamida 5 xil apostrof bilan yozilishi mumkin.
- 2027-yildan Ş, Ç, Ö, Ğ rasmiy (0-bo'lim) [S8][S9][S10].
- PostgreSQL `unaccent` Neon'da bor, lekin uning qoidalar faylini Neon'da **o'zgartirib bo'lmaydi**; qoidalar asosan Yevropa tillari uchun;
  `unaccent()` IMMUTABLE emas, indeks uchun o'ram funksiya kerak [S6].
- `pg_trgm` (o'xshashlik, xato yozuvni topish) Neon'da bor [S7][S27].

**Variantlar:**

| Variant | Qanday | Afzallik | Kamchilik |
|---|---|---|---|
| 1. Ilova kodida bitta `normalize()` funksiyasi + bazada `search_key` ustuni | Admin saqlaganda `search_key` hisoblanadi; qidiruvda so'rov ham shu funksiyadan o'tadi | Sayt, bot va Mini App **bitta** funksiyadan foydalanadi, natijalar bir xil; unit test oson; kirill→lotin qoidalarini to'liq boshqaramiz | Funksiyani o'zimiz yozamiz va test qilamiz |
| 2. Faqat PostgreSQL (`unaccent` + `translate()`) | SQL funksiya | Kod kam | Kirill qoidalari (е→ye, ц) SQL da noqulay; Neon'da `unaccent` qoidalarini o'zgartirib bo'lmaydi [S6]; test qilish qiyinroq |
| 3. Tashqi qidiruv servisi (Algolia, Meilisearch) | Alohida indeks | Xato yozuvni ham topadi | 12 do'kon uchun ortiqcha; yana bir servis va kalit |

**Tartiblash (dasturchi talabi):** 1-daraja: aynan mos (registr va apostrof turini tenglashtirgandan keyin); 2-daraja: faqat
normallashtirish orqali topilgan (masalan "dokon" → "do'kon").

**Fikr:** 1-variant. Yagona shakl taklifi: kichik harf → kirill lotinga → ş/ç/ğ/ö/õ → sh/ch/g/o → barcha apostrof turlari olib tashlanadi.
Rus nomlari ham shu funksiyadan o'tadi (ikki tomon bir xil o'girilgani uchun "обувь" baribir "обувь" ni topadi); щ, ы kabi rus harflari uchun qoida qo'shiladi.
12 do'kon uchun `pg_trgm` va tashqi servis kerak emas; xato yozuv (typo) qidiruvi P2.
Test ro'yxati (Build'da): do'kon / dokon / doʻkon / do‘kon / дўкон / dökon; sharf / şarf / шарф; nomida aynan "dokon" bo'lgan do'kon birinchi turadi.

### 2.4 Telegram bot va umumiy backend

**Faktlar:**
- TZ: rasmiy Bot API, webhook, Mini App uchun HTTPS va serverda avtorizatsiya tekshiruvi (TZ 5-bo'lim).
- grammY (TypeScript) Vercel serverless funksiyasida webhook bilan ishlaydi: `webhookCallback(bot, "https")`; webhook
  `https://<app>.vercel.app/api/bot` ga `setWebhook` bilan o'rnatiladi [S5].
- aiogram 3 (Python) webhook uchun FastAPI bilan ham ishlatiladi [S26].

**Fikr:** bot alohida server emas, portalning bitta API marshruti bo'lsin: bitta repo, bitta deploy, bitta baza.
Shunda admin o'zgarishi sayt, bot va Mini App'da darhol bir xil ko'rinadi (PRD F12).

### 2.5 Admin autentifikatsiyasi (Express + JWT)

**Faktlar:**
- Parol xeshlash: OWASP birinchi navbatda **Argon2id** (kamida m=19 MiB, t=2, p=1) ni tavsiya qiladi; bcrypt faqat "legacy" tizimlar uchun, work factor ≥10 va parol uzunligi 72 bayt bilan cheklanadi [S43].
- JWT: `alg: none` rad etilishi, qabul qilinadigan algoritm **aniq** ko'rsatilishi (masalan faqat HS256), muddat qisqa bo'lishi; bekor qilish uchun `jti` bo'yicha denylist [S44].
- `rate-limiter-flexible` hisoblagichlarni MongoDB kolleksiyasida saqlay oladi (mongoose bilan ishlaydi, TTL indeks eski yozuvlarni o'zi o'chiradi) [S45].

**Fikr (MVP uchun):**
- Vercel'da Express bitta funksiya, lekin bir vaqtda bir nechta instansiya ishlashi mumkin; xotiradagi (memory) rate limit hisoblagichi ular o'rtasida umumiy emas. Shuning uchun hisoblagich MongoDB'da saqlanadi (IP + login bo'yicha, masalan 15 daqiqada 5 urinish).
- Admin parol xeshi: Argon2id (`argon2` paketi); bitta admin akkaunti seed skript bilan yaratiladi, bazada faqat xesh.
- Login → JWT (HS256, 8 soat), `httpOnly; Secure; SameSite=Lax` cookie; chiqishda cookie o'chiriladi. Bitta admin uchun denylist P1.
- Admin formalarida CSRF himoyasi: `SameSite` cookie + POST formalar; aniq usul Planning'da tanlanadi.
- AGENTS.md 7-bo'lim: auth kodi ship qilinishidan oldin alohida sessiyada mustaqil review qilinadi.

### 2.6 Rasmlarni saqlash

**Faktlar:**
- Vercel Hobby'da funksiyaga keladigan so'rov tanasi **4.5 MB** bilan cheklangan; 20 MiB faqat Pro/Enterprise uchun (beta) [S46][S47].
- Vercel Blob Hobby'da bepul: **1 GB** saqlash, 10 000 oddiy va 2 000 "advanced" (yuklash) operatsiya, 10 GB trafik oyiga; limitdan oshsa Blob 30 kunga yopiladi, pul olinmaydi [S48].
- Katta fayllar uchun tavsiya: brauzerdan to'g'ridan-to'g'ri Blob'ga yuklash (client upload), server faqat ruxsat tokeni beradi [S47].
- MongoDB Atlas M0 jami 0.5 GB [S39].

**Fikr:** rasmlar Vercel Blob'da (public store), bazada faqat URL (rasmni bazaga yozish 0.5 GB ni tez tugatadi). Admin yuklashdan oldin brauzerda
rasm kichraytiriladi (masalan 1600 px, WebP), server tomonda tur (jpeg/png/webp) va hajm (≤ 2 MB) tekshiriladi. 12 do'kon + aksiyalar uchun
~100 rasm 1 GB ga bemalol sig'adi. Muqobil: Cloudinary (rasm transformatsiyasi bor) — yana bir servis va kalit; limitlari bu tadqiqotda tekshirilmadi.

### 2.7 Audit log

**Faktlar (OWASP Logging Cheat Sheet [S49]):**
- Har yozuvda "qachon, qayerda, kim, nima": vaqt, ilova/endpoint, foydalanuvchi va manba (IP), hodisa turi va tavsifi.
- Logga **yozilmaydi**: parollar, tokenlar, session ID, baza ulanish satri, kalitlar.
- Loglar o'zgartirishdan himoyalanadi: kirish cheklanadi, o'zgartirish aniqlanadi.

**Fikr (MVP, decisions.md dagi "oddiy audit log" bilan mos):** alohida `auditLogs` kolleksiyasi: `adminId`, `action` (create/update/delete/deactivate/login),
`entityType`, `entityId`, `entityName`, `createdAt`. Ilovada faqat **qo'shish** va **o'qish** bor, tahrir va o'chirish yo'q.
Yozuv o'zgarish bilan bir xil service funksiyasida yoziladi (bitta joyda, unutilmasin). Eski/yangi qiymat (diff) P1.

### 2.8 Telegram webhook xavfsizligi

**Faktlar (Bot API [S50]):**
- Webhook URL faqat HTTPS; portlar 443, 80, 88, 8443.
- `setWebhook` da `secret_token` (1–256 belgi: A–Z, a–z, 0–9, `_`, `-`) berilsa, Telegram har so'rovda uni `X-Telegram-Bot-Api-Secret-Token` sarlavhasida yuboradi: so'rov haqiqatan Telegram'dan kelganini shu orqali tekshirish mumkin.
- 2XX bo'lmagan javobda Telegram qayta yuboradi, keyin to'xtaydi; `drop_pending_updates` bilan navbatni tozalash mumkin.
- grammY `webhookCallback` Express adapteriga ega [S37].

**Fikr:** `secret_token` `.env` dan olinadi, sarlavha mos kelmasa 401; bot tokeni va secret faqat `.env` da (`.env.example` da bo'sh);
javob tez qaytariladi; bir xil `update_id` ikki marta kelsa zarar qilmaydigan handlerlar. Mini App so'rovlari uchun `initData` HMAC tekshiruvi (2.1).

---

## 3. Stack va vositalar

| Variant | Afzalligi | Kamchiligi | Narx / bepul limit (2026-12-20) | Manba |
|---|---|---|---|---|
| **A. Next.js (full-stack) + PostgreSQL (Neon) + grammY, Vercel'da** | TZ taklifiga mos (Next.js, SSR/SEO, PostgreSQL, webhook); bitta til (TypeScript), bitta repo; HTTPS avtomatik; bot ham shu deployda | Serverless "sovuq start"; Neon 5 daqiqa harakatsizlikdan keyin uxlaydi, birinchi so'rov sekinroq | Vercel Hobby: bepul, 1M funksiya chaqiruvi, 100 GB trafik, funksiya maks. 300 s [S3]. Neon Free: loyiha uchun 1 GB, 100 CU-soat/oy [S4] | [S3][S4][S5] |
| B. Python: FastAPI + aiogram + frontend, Render'da | Python o'rganish uchun yaxshi; aiogram mashhur | Ikki til (frontend JS + backend Python); Render Free 15 daqiqada uxlaydi, uyg'onishi ~1 daqiqa (bot javobi kechikadi); bepul Postgres **30 kundan keyin o'chadi** [S13] | Render Free: 750 soat/oy, Postgres 1 GB, 30 kun [S13] | [S13][S26] |
| C. Next.js + Supabase (baza, auth, storage) | Tayyor auth va fayl saqlash | Bepul loyiha bir hafta faolsiz bo'lsa **pauza** qilinadi [S28]; backend "sehri" ko'p, o'rganish kamroq | Supabase Free (aniq limitlarni qo'lda tekshirish) | [S28] |

### 3.1 Express.js varianti va Next.js bilan solishtirish (dasturchi so'rovi, 2026-12-20)

Dasturchi Node.js, Express.js va TypeScript ni o'rgangan; React/Next.js tajribasi hali aniqlanmagan.

**Faktlar:**
- Vercel Express ilovasini sozlamasiz (zero-config) aniqlaydi: `src/index.ts` da `export default app`; butun ilova **bitta Vercel Function** bo'lib ishlaydi; statik fayllar `public/` dan CDN orqali beriladi, `express.static()` e'tiborga olinmaydi [S36].
- grammY `webhookCallback(bot, "express")` adapteriga ega (standart adapter) [S37], ya'ni bot Express ichida bitta marshrut bo'ladi.
- Express 5.1 npm'da standart (`latest`) versiya [S38].
- TZ: "Next.js/React **yoki teng quvvatli texnologiya**; mobile-first, SEO uchun serverda render" (TZ 5-bo'lim). Express + server shablonlar ham serverda render qiladi.

| Mezon | D. Express + TypeScript + EJS (server shablonlar) + oz vanilla TS | D2. Express API + React (Vite) SPA | A. Next.js (full-stack) |
|---|---|---|---|
| Dasturchi biladimi | Ha (Express, TS); EJS 1–2 soatda o'rganiladi | Express ha, React ? | App Router, Server Components, Server Actions: yangi tushunchalar |
| Loyiha qismlari | 1 ilova: sahifalar, admin, API, bot | 2 qism: API + frontend, ikki build | 1 ilova |
| SEO (TZ talabi) | Yaxshi: HTML serverda | Zaif: sahifa brauzerda yig'iladi | Yaxshi (SSR) |
| Interaktivlik (xarita zoom, jonli qidiruv) | Vanilla TS + `svg-pan-zoom`; ko'proq qo'lda DOM ishi | Qulay (React) | Qulay (React komponentlar) |
| Admin panel (CRUD formalar) | Oddiy HTML formalar + server validatsiya: tez | Formalar + API + holat boshqaruvi | Server Actions bilan tez, lekin yangi tushuncha |
| Bot va Mini App | grammY express adapteri; Mini App = o'sha sahifalar | Xuddi shunday | grammY route handler |
| Bepul hosting | Vercel Hobby (bitta funksiya) [S36] | Vercel (ikkita loyiha yoki bitta) | Vercel Hobby |
| 7 kunlik xavf | **Past**: tanish asbob, kam "sehr" | O'rta: ikki qism, SEO ishi | O'rta–yuqori, agar React/Next tanish bo'lmasa |
| Portfolio va bozor | Backend asoslarini ko'rsatadi; frontend "oddiyroq" ko'rinadi | Zamonaviy frontend | Zamonaviy, ish e'lonlarida ko'p uchraydi (fikr, manba yo'q) |

**Fikr:** agar React ni bilmasangiz, **D varianti (Express + EJS)** 7 kunda ishlaydigan MVP uchun eng xavfsiz yo'l: yangi narsa faqat EJS va Telegram,
qolgani tanish. Agar React ni ishonch bilan bilsangiz, A (Next.js) bir xil vaqtda chiroyliroq interaktiv UI beradi. D2 tavsiya qilinmaydi:
SEO talabi va ikki qismli build 7 kunga og'ir. Har ikki holatda baza (Neon Postgres), bot (grammY) va hosting (Vercel) bir xil qoladi.

### 3.2 Dasturchi biladigan stack: Handlebars va MongoDB (dasturchi so'rovi, 2026-12-20)

Dasturchi tajribasi: Node.js, Express.js, TypeScript, MongoDB, Mongoose, JWT, Handlebars; React asoslari (unutilgan).

**Faktlar:**
- MongoDB Atlas Free (M0): 0.5 GB ma'lumot + indekslar, 500 ta ulanish, sekundiga 100 operatsiya, 7 kunda 10 GB trafik;
  30 kun **hech qanday ulanish bo'lmasa** pauza qilinadi (qayta yoqish mumkin); bepul backup hozircha yopiq preview [S39].
- Vercel'da baza ulanishi so'rov handler'idan **tashqarida** yaratiladi va `attachDatabasePool()` bilan ulanadi; bu MongoDB drayverini ham qo'llaydi [S40].
- Vercel funksiyasi shablon fayllarni (views) faqat bundle'ga tushsa o'qiydi: yo'l `path.join(process.cwd(), 'views', ...)` bilan quriladi,
  fayl tushib qolsa `vercel.json` da `includeFiles` ishlatiladi; aks holda lokalda ishlab, deploy'da `ENOENT` xatosi chiqadi [S41].

**Handlebars va EJS:** talablar (SEO, xarita, bot, Mini App) uchun farqi yo'q: ikkalasi ham HTML ni serverda tayyorlaydi.
Handlebars "logikasiz" shablon (shartlar va sikllar helper orqali), EJS ichida to'liq JS yozish mumkin. **Fikr:** Handlebars, chunki tanish.

**MongoDB va PostgreSQL (bizning ma'lumot modeli bo'yicha):**

| Mezon | MongoDB (Mongoose) | PostgreSQL |
|---|---|---|
| Dasturchi biladimi | Ha | Yo'q (SQL yangi mavzu) |
| Ma'lumot modeli | do'kon → kategoriya, qavat/zona; aksiya → do'kon (ixtiyoriy); audit log → admin: `ref` + `populate` bilan yetarli | Jadval va foreign key bilan tabiiy |
| Qidiruv normallashtirish | Ilova kodidagi `normalize()` + `searchKey` maydoni (2.3), indeks bilan; bazaga bog'liq emas | Xuddi shunday (`unaccent` baribir yetarli emas, 2.3) |
| Audit log | Har o'zgarish bitta hujjat: tabiiy | Bitta jadval: tabiiy |
| Bepul hosting | Atlas M0, 0.5 GB [S39] | Neon Free, 1 GB [S4] |
| Kelajak (marketplace, buyurtma, to'lov, analitika) | Ishlaydi, lekin bog'liq ma'lumot ko'paygani sari sxema intizomini Mongoose orqali o'zimiz saqlaymiz (fikr) | Bog'liq ma'lumot va hisobotlar uchun kuchliroq (fikr) |
| TZ | Taklif PostgreSQL edi, majburiy emas (TZ boshida: "stack tavsiyalari majburiy emas") | TZ taklifi |

**Fikr:** 12 do'kon, 2 qavat va 7 kun uchun MongoDB to'liq yetadi va vaqtni tejaydi. SQL — sizning bilim bo'shlig'ingiz; uni keyingi portfolio loyihasida
maqsadli o'rganish tavsiya qilinadi (AGENTS.md: bo'shliqlarni ongli ravishda to'ldirish). Kelajakda marketplace qo'shilsa, bazani almashtirish
yoki ikkinchi servis qo'shish qayta ko'rib chiqiladi; buning uchun ma'lumotga kirishni alohida qatlamga (repository/service) ajratamiz.

**JWT (admin login):** token `localStorage` da emas, `httpOnly`, `Secure`, `SameSite` cookie'da saqlanadi (XSS orqali o'g'irlanmasligi uchun);
login endpoint'ida rate limiting (AGENTS.md 7-bo'lim). Tafsilot Planning'da.

**Xarita va Mini App Handlebars bilan:** SVG qavat rejasi partial sifatida serverda sahifaga qo'yiladi; zoom va zona bosish oz vanilla TS + `svg-pan-zoom` [S24] bilan.
Mini App o'sha sahifalar, Telegram ichida tema va BackButton uchun kichik skript.

**Xavfsizlik fakti:** Next.js 2026-12-15 da 8 ta "high" zaiflikni tuzatgan; tuzatilgan versiyalar **16.5.2** (Active LTS) va 15.5.31 [S29].
Build boshlanganda 16.5.2 yoki undan yangisi olinadi.

**Hosting limitlari (rasmiy manbalardan, 2026-12-20):**

| Servis | Bepul reja limiti | Bizga ta'siri | Manba |
|---|---|---|---|
| Vercel Hobby (shartlar) | "Hobby rejasida xizmatlardan faqat **shaxsiy yoki notijorat** maqsadda foydalanasiz"; "notijorat" ta'rifi berilmagan | Portfolio demo uchun mos; haqiqiy savdo markaziga topshirilsa pullik reja kerak | [S51] |
| Vercel Hobby (funksiyalar) | 1M chaqiruv, 4 CPU-soat, 360 GB-soat xotira, 100 GB trafik oyiga; funksiya maks. 300 s; runtime log 1 soat | 12 do'konli demo uchun yetarli | [S3] |
| Vercel funksiya so'rov tanasi | 4.5 MB (Hobby) | Rasm yuklashda hisobga olinadi (2.6) | [S46][S47] |
| Vercel Blob (Hobby) | 1 GB, 10K oddiy / 2K advanced operatsiya, 10 GB trafik oyiga; oshsa 30 kun blok | ~100 rasm uchun yetarli | [S48] |
| MongoDB Atlas M0 | 0.5 GB, 500 ulanish, 100 op/s, 7 kunda 10 GB; 30 kun ulanishsiz pauza | Yetarli; ulanish handler'dan tashqarida | [S39][S40] |
| Telegram Bot API | Bepul; webhook HTTPS, port 443/80/88/8443 | Vercel HTTPS (443) mos | [S50] |

---

## 4. AI modellar / API lar

MVP da AI funksiya yo'q (PRD). Tashqi API: faqat Telegram Bot API [S1].

---

## 5. Tavsiya (fikr, fakt emas)

1. **Stack (3.1–3.2, dasturchi tajribasi hisobga olingan):** Express 5 + TypeScript + **Handlebars** (server render) + **MongoDB Atlas (Mongoose)** + JWT (httpOnly cookie) + grammY (express adapter), hammasi Vercel Hobby'da.
   Sabab: hamma qism dasturchiga tanish, 7 kunda eng kam xavf; server render SEO talabini qoplaydi; bepul HTTPS darhol (Telegram sinovi uchun);
   bepul baza o'chib ketmaydi (faqat 30 kun ulanishsiz pauza). Muqobil: PostgreSQL (Neon) — SQL o'rganish uchun; Next.js — React yaxshi tanish bo'lsa.
2. **Mini App:** alohida ilova emas, shu adaptiv sayt; Telegram ichida tema, BackButton va safe-area; `initData` serverda HMAC bilan tekshiriladi.
3. **Xarita:** har qavat uchun qo'lda chizilgan inline SVG, har zona `id` bilan; zoom kutubxonasi Planning'da tanlanadi (Express variantida `svg-pan-zoom`, Next.js variantida `react-zoom-pan-pinch`).
4. **Qidiruv (dasturchi tasdiqladi, 2026-12-20):** ilova kodida bitta `normalize()` + bazada `searchKey` maydoni; ikki darajali tartib (aynan mos birinchi); kirill, lotin, Ş Ç Ö Ğ va apostrof variantlari bir xil natija beradi; tashqi qidiruv servisi yo'q, xato yozuv qidiruvi P2.
   Rasmiy 2027 alifbosi (Ş Ç Ö Ğ) bu talabni qulaylik emas, **zarurat** qiladi.
5. **Deploy erta:** 1-stage oxirida oddiy sahifa va bot Vercel'da turishi kerak, shunda Telegram'da telefondan har kuni sinash mumkin.

Bu tavsiyalarni dasturchi tasdiqlaydi; yakuniy tanlov Faza 3 (Planning) da `decisions.md` ga yoziladi.

---

## Manbalar

- [S1] [Telegram Mini Apps (core.telegram.org)](https://core.telegram.org/bots/webapps) — tekshirildi 2026-12-20
- [S2] [Init data (docs.telegram-mini-apps.com)](https://docs.telegram-mini-apps.com/platform/init-data) — tekshirildi 2026-12-20
- [S3] [Vercel Hobby plan](https://vercel.com/docs/plans/hobby) va [Fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines) — tekshirildi 2026-12-20
- [S4] [Neon Free plan](https://neon.com/docs/introduction/free-plan) — tekshirildi 2026-12-20
- [S5] [grammY: Hosting on Vercel](https://grammy.dev/hosting/vercel) — tekshirildi 2026-12-20
- [S6] [Neon: unaccent](https://neon.com/docs/extensions/unaccent) — tekshirildi 2026-12-20
- [S7] [Neon: pg_trgm](https://neon.com/docs/extensions/pg_trgm) — qidiruv natijasi, 2026-12-20
- [S8] [gov.uz: Changes to the Uzbek alphabet introduced in 2026](https://gov.uz/en/uzbmb/news/view/241113) — tekshirildi 2026-12-20
- [S9] [Gazeta.uz: Senate approves new version of Uzbek alphabet of 28 letters](https://www.gazeta.uz/en/2026/09/10/uzb-alphabet/) — tekshirildi 2026-12-20
- [S10] [UzDaily: Mirziyoyev signs law revising Uzbekistan's Latin alphabet](https://www.uzdaily.uz/en/mirziyoyev-signs-law-revising-uzbekistans-latin-alphabet/) — tekshirildi 2026-12-20
- [S11] [Wikipedia: Uzbek alphabet, islohot tarixi](https://en.wikipedia.org/wiki/Uzbek_Latin) — tekshirildi 2026-12-20
- [S12] [Wikipedia: Uzbek alphabet, kirill↔lotin jadvali va apostroflar](https://en.wikipedia.org/wiki/Uzbek_Latin) — tekshirildi 2026-12-20
- [S13] [Render: Deploy for Free](https://render.com/docs/free) — tekshirildi 2026-12-20
- [S14] [tcmall.uz](https://tcmall.uz) — tekshirildi 2026-12-20
- [S15] [Voyage.uz: Tashkent City Mall guide](https://voyage.uz/guides/guide-tashkent-city-mall/) — tekshirildi 2026-12-20
- [S16] [Afisha.uz: Samarqand Darvoza](https://www.afisha.uz/uz/places/samarqand-darvoza) — tekshirildi 2026-12-20
- [S17] [Occupi: Samarqand Darvoza](https://getoccupi.com/malls/samarqand-darvoza) — tekshirildi 2026-12-20
- [S18] [Westfield Sydney: in-app map](https://www.westfield.com.au/sydney/news/J7agsrF0xNdF8PAiJbEZo/in-app-map) — tekshirildi 2026-12-20
- [S19] [Mappedin product overview](https://www.mappedin.com/product-overview/) (vendor da'volari) — tekshirildi 2026-12-20
- [S20] [Codrops: Interactive 3D Mall Map](https://tympanus.net/codrops/2016/04/13/interactive-3d-mall-map/) — tekshirildi 2026-12-20
- [S21] [TON docs: TMA examples](https://docs.ton.org/v3/guidelines/dapps/tma/tutorials/app-examples) — qidiruv natijasi, 2026-12-20
- [S22] [GitHub: tma-cafe](https://github.com/yuzefovichalex/tma-cafe) — qidiruv natijasi, 2026-12-20
- [S23] [npm: react-zoom-pan-pinch](https://npmjs.com/package/react-zoom-pan-pinch) — tekshirildi 2026-12-20
- [S24] [GitHub: svg-pan-zoom](https://github.com/bumbu/svg-pan-zoom) — tekshirildi 2026-12-20
- [S25] [Leaflet: Non-geographical maps (CRS.Simple)](https://leafletjs.com/examples/crs-simple/crs-simple.html) — qidiruv natijasi, 2026-12-20
- [S26] [aiogram changelog](https://docs.aiogram.dev/en/v3.13.1/changelog.html), [aiogram-fastapi-server](https://pypi.org/project/aiogram-fastapi-server/0.1.0) — qidiruv natijasi, 2026-12-20
- [S27] [PostgreSQL: pg_trgm](https://www.postgresql.org/docs/18/pgtrgm.html) — qidiruv natijasi, 2026-12-20
- [S28] [Supabase: Do free projects pause?](https://supabase.com/kb/faqs/platform/free-project-pausing) — tekshirildi 2026-12-20
- [S29] [Next.js: December 2026 security release](https://nextjs.org/blog/upcoming-nextjs-security-release-december-2026) — tekshirildi 2026-12-20
- [S30] [The Dubai Mall](https://www.thedubaimall.com) — tekshirildi 2026-12-20 (dasturchi tavsiyasi)
- [S31] [Emaar: Navigating The Dubai Mall is now easier than ever](https://www.emaar.com/en/press-release-listing/navigating-the-dubai-mall-is-now-easier-than-ever) — tekshirildi 2026-12-20
- [S32] [Mall of America](https://www.mallofamerica.com) — tekshirildi 2026-12-20 (dasturchi tavsiyasi)
- [S33] [Mall of America: Directory](https://www.mallofamerica.com/directory) — tekshirildi 2026-12-20
- [S34] [Chadstone: Centre map](https://www.chadstone.com.au/directions/centre-map) — tekshirildi 2026-12-20 (dasturchi tavsiyasi)
- [S35] [Mappedin map gallery: Chadstone Shopping Centre](https://www.mappedin.com/map-gallery/chadstone-shopping-centre/) — tekshirildi 2026-12-20
- [S36] [Vercel: Deploy an Express App on Vercel](https://vercel.com/docs/frameworks/backend/express) (yangilangan 2026-12-16) — tekshirildi 2026-12-20
- [S37] [grammY: webhookCallback](https://grammy.dev/ref/core/webhookcallback) — tekshirildi 2026-12-20
- [S38] [Express 5.1 now the default on npm (expressjs.com)](https://expressjs.com/en/blog/2025-03-31-v5-1-latest-release) — qidiruv natijasi, 2026-12-20
- [S39] [MongoDB Atlas: Free and shared cluster limitations](https://mongodb.com/docs/atlas/reference/free-shared-limitations/) — tekshirildi 2026-12-20
- [S40] [Vercel: Manage database connection pools with Fluid compute](https://vercel.com/kb/guide/efficiently-manage-database-connection-pools-with-fluid-compute) — tekshirildi 2026-12-20
- [S41] [Vercel: How can I use files in Vercel Functions?](https://vercel.com/kb/guide/how-can-i-use-files-in-serverless-functions) — tekshirildi 2026-12-20
- [S42] [Lex.uz: O'RQ-1184-son Qonun, 21.10.2026](https://lex.uz/uz/docs/8548754) ([hujjat pasporti](https://www.lex.uz/uz/doc-passport/8548754)) — tekshirildi 2026-12-20
- [S43] [OWASP: Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) — tekshirildi 2026-12-20
- [S44] [OWASP: JSON Web Token Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html) — tekshirildi 2026-12-20
- [S45] [rate-limiter-flexible: Mongo](https://github.com/animir/node-rate-limiter-flexible/wiki/Mongo) — tekshirildi 2026-12-20
- [S46] [Vercel changelog: request bodies up to 20 MiB (Pro/Enterprise, beta)](https://vercel.com/changelog/vercel-functions-now-support-request-bodies-up-to-20mib) — tekshirildi 2026-12-20
- [S47] [Vercel: How to bypass the body size limit](https://vercel.com/kb/guide/how-to-bypass-vercel-body-size-limit-serverless-functions) — tekshirildi 2026-12-20
- [S48] [Vercel Blob: Pricing and Limits](https://vercel.com/docs/vercel-blob/usage-and-pricing) (yangilangan 2026-12-16) — tekshirildi 2026-12-20
- [S49] [OWASP: Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) — tekshirildi 2026-12-20
- [S50] [Telegram Bot API: setWebhook](https://core.telegram.org/bots/api) — tekshirildi 2026-12-20
- [S51] [Vercel Terms of Service, 4-bo'lim (Hobby Plan)](https://vercel.com/legal/terms) — tekshirildi 2026-12-20
