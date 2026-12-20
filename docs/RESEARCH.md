# Research: Mohir Mall (veb-portal, admin panel, Telegram bot va Mini App)

| | |
|---|---|
| **Faza** | 2 — Research |
| **Sana** | 2026-12-20 (barcha narx va limitlar shu sanadagi holat) |
| **Holat** | Dasturchi tasdiqlagan; stack tanlangan (`docs/decisions.md`) |
| **Mualliflar** | Dasturchi + Claude (AI) |
| **Asos** | `docs/PRD.md` (9-bo'lim savollari), TZ 5-bo'lim (stack faqat taklif, majburiy emas) |

**Qanday o'qish kerak.** Faqat xulosa kerak bo'lsa, **Executive Summary** ni o'qing (1 sahifa). Batafsil dalillar 1–9-bo'limlarda.
Har bir bo'limda **Faktlar** (manba bilan, `[S1]` kabi belgilar oxiridagi ro'yxatga ishora qiladi) va **Fikr** (bizning xulosamiz) alohida yozilgan.
Notanish atamalar oxiridagi **Atamalar lug'ati** da qisqa tushuntirilgan.

**Qanday tadqiq qilindi.** Avval rasmiy hujjatlar (lex.uz, gov.uz, core.telegram.org, vercel.com/docs, mongodb.com/docs, OWASP), keyin yangilik
saytlari (gazeta.uz, uzdaily.uz), bloglar faqat rasmiy manba bo'lmaganda. Sahifasi ochib o'qilgan manbalar "tekshirildi", faqat qidiruv
natijasidan olinganlari "qidiruv natijasi" deb belgilangan (6 ta; asosiy qarorlarga ta'sir qilmaydi).

---

## Executive Summary

### Asosiy topilmalar

1. **Ş, Ç, Ö, Ğ endi rasmiy o'zbek harflari.** O'RQ-1184-son Qonun (21.10.2026) Sh, Ch, Oʻ, Gʻ ni Ş, Ç, Ö, Ğ bilan almashtiradi; qonun
   **2027-yil 22-aprelda** kuchga kiradi, o'tish davrining yakuniy muddati yo'q [S42]. Eski lotin, yangi lotin va kirill uzoq vaqt aralash
   yuradi, shuning uchun yozuvdan mustaqil qidiruv qulaylik emas, **zarurat**. Dasturchi tasdiqlagan harf moslashuvi qonunga to'liq mos.
2. **Bozorda bo'shliq bor.** 9 ta o'xshash loyihadan hech birida bir vaqtda "do'kon → xaritada to'g'ri qavat", yozuvdan mustaqil qidiruv va
   Telegram Mini App uchramadi. Toshkentdagi Samarqand Darvoza (6 qavat, ~100 do'kon) da hatto rasmiy sayt va katalog topilmadi [S16][S17].
3. **Mini App uchun alohida ilova shart emas.** Mini App oddiy veb-sahifa; bitta adaptiv sayt Telegram ichida ham ochiladi [S1].
4. **Interaktiv xarita uchun inline SVG yetarli.** Har do'kon zonasi alohida element bo'ladi; pullik SaaS (Mappedin) kerak emas [S20][S24].
5. **Bepul hosting MVP va portfolio uchun yetadi**, lekin Vercel Hobby faqat shaxsiy/notijorat foydalanish uchun [S51]: haqiqiy savdo
   markaziga topshirilsa pullik reja kerak.

### Tanlangan stack (dasturchi qarori, 2026-12-20)

| Qism | Tanlov | Nega |
|---|---|---|
| Backend | Node.js + **Express 5** + **TypeScript** | Dasturchiga tanish; Vercel uni sozlamasiz bitta funksiya sifatida ishga tushiradi [S36] |
| Sahifalar (sayt + Mini App) | **Handlebars** (serverda render) + oz vanilla TypeScript | Tanish; HTML serverda tayyorlanadi, SEO talabi bajariladi |
| Baza | **MongoDB Atlas** (Mongoose), bepul M0 | Tanish; 12 do'konlik ma'lumot uchun yetarli [S39] |
| Admin kirish | **JWT** `httpOnly` cookie'da, parol **Argon2id** bilan xeshlangan | OWASP tavsiyalari [S43][S44] |
| Telegram bot | **grammY**, webhook, Express adapteri | Bot alohida server emas, shu ilovaning bitta marshruti [S37] |
| Xarita | Inline SVG + **@panzoom/panzoom** (Planning'da svg-pan-zoom o'rniga, `decisions.md`) | Har zona bosiladigan element; pinch-zoom kutubxonaning o'zida bor |
| Rasmlar | **Vercel Blob** (bazada faqat URL) | Bepul 1 GB [S48] |
| Hosting | **Vercel Hobby**, HTTPS avtomatik | Telegram webhook va Mini App HTTPS talab qiladi [S50] |

### Nega aynan shu stack

- **Muddat:** 7 kun, bitta dasturchi. Har bir qism dasturchiga tanish; yangi narsa faqat Telegram (bot, Mini App) va SVG xarita.
- **Talablar qoplanadi:** SEO (server render), interaktiv xarita (SVG + JS), bot va Mini App (bitta ilova, bitta baza), admin panel.
- **Bitta ilova, bitta deploy, bitta baza:** admin o'zgarishi sayt, bot va Mini App'da darhol bir xil ko'rinadi (PRD F12).
- **Rad etilgan variantlar** (batafsil 5-bo'lim): Next.js (React va Next.js ni qayta o'rganish kerak), PostgreSQL (SQL yangi mavzu),
  Python + Render (bepul baza 30 kunda o'chadi, server uxlab qoladi), Express API + React SPA (SEO zaif, ikki qism).

### Muhim qarorlar (`docs/decisions.md` da)

| Qaror | Holat |
|---|---|
| MVP stack: Express + TypeScript + Handlebars + MongoDB Atlas + grammY, Vercel'da | Dasturchi tanladi |
| Qidiruv: bitta `normalize()` funksiyasi + bazada `searchKey`; aynan mos natijalar birinchi | Dasturchi tasdiqladi |
| Ş Ç Ö Ğ rasmiy alifbo harflari sifatida qidiruvga kiritiladi | Qonun bilan tasdiqlangan |

### Xavflar va choralar

| Xavf | Ta'siri | Chora |
|---|---|---|
| Vercel Hobby faqat notijorat foydalanish uchun [S51] | Haqiqiy mijozga topshirishda | Portfolio demo uchun mos; real ishga tushirishda pullik reja (OPEN_QUESTIONS #9 byudjet) |
| Serverless'da baza ulanishlari ko'payib ketishi [S40] | Atlas limiti (500 ulanish) to'ladi | Ulanish so'rovdan tashqarida bir marta ochiladi (6-bo'lim) |
| Handlebars shablonlari deploy'da topilmasligi [S41] | Lokalda ishlaydi, serverda `ENOENT` xatosi | Yo'l `process.cwd()` orqali, kerak bo'lsa `includeFiles` |
| Rasm yuklash 4.5 MB chegarasi [S46] | Katta rasm yuklanmaydi | Rasm brauzerda kichraytiriladi (7-bo'lim) |
| Telegram faqat HTTPS bilan ishlaydi [S50] | Telefonda kech sinab ko'rish | 1-stage oxirida deploy, har kuni telefonda sinov |
| MongoDB kelajakdagi marketplace uchun kuchsizroq (fikr) | Keyingi versiyada qayta qurish | Baza bilan ishlash alohida qatlamda; P2 boshlanganda qayta ko'rib chiqiladi |
| Bepul rejalarda backup yo'q (Atlas M0 da yopiq preview [S39]) | Ma'lumot yo'qolishi | Demo ma'lumot seed skriptda saqlanadi, istalgan vaqtda qayta yuklanadi |

---

## 1. O'xshash loyihalar

**Faktlar:**

| Loyiha | Havola | Nimasi yaxshi | Nimasi yomon / bizga saboq |
|---|---|---|---|
| Tashkent City Mall (Toshkent) | [tcmall.uz][S14] | RU/EN/UZ tillari, qidiruv, 5 ta kategoriya, alohida "sxema" sahifasi [S14]; 160 do'kon, 45 ovqatlanish joyi [S15] | Bosh sahifada aksiyalar va qavat filtri ko'rinmadi; ba'zi bo'limlar "Loading..." holatida qoladi [S14] |
| Samarqand Darvoza (Toshkent) | [afisha.uz][S16], [occupi][S17] | Instagram va Telegram kanali bor [S16] | 6 qavat, ~100 do'kon [S17], lekin rasmiy sayt, katalog va xarita topilmadi [S16]: aynan biz hal qiladigan muammo |
| The Dubai Mall (BAA) | [thedubaimall.com][S30] | Premium ohang; aniq kategoriyalar; qidiruvda All / Shop / Offers / Events filtri; aksiya va tadbirlar alohida bo'lim [S30]; ilovada ichki yo'l ko'rsatish [S31] | 12 do'konlik demo uchun bo'limlar juda ko'p. Ovozli xabardagi "kechki chiroqlar" uslubi uchun namuna (vizual uslub dizayn bosqichida skrinshotlar bilan o'rganiladi) |
| Mall of America (AQSh) | [mallofamerica.com][S32] | Katalogda **Ro'yxat / Xarita** almashtirgich, kategoriya filtri, A–Z indeksi [S33] | Qavat filtri ko'rinmadi [S33] |
| Chadstone (Avstraliya) | [chadstone.com.au][S34] | 5 qavat, 550+ do'kon; nom bo'yicha qidiruv, qavat bo'yicha ko'rish; ijarachi o'zgarishlari xaritada darhol yangilanadi [S35] | Xarita pullik Mappedin asosida [S35] |
| Westfield ilovasi (Avstraliya) | [westfield.com.au][S18] | Katalog yoki xaritadan do'kon tanlab yo'l ko'rsatish; lift/pandus marshrutlari [S18] | Faqat mobil ilovada [S18]; bunday navigatsiya MVP dan katta |
| Mappedin (SaaS) | [mappedin.com][S19] | 3D ko'p qavatli xarita; ijarachi ma'lumoti va aksiyalar bitta CMS dan; 40+ til [S19] | Narx ochiq emas [S19]; vendorga bog'lanib qolish |
| Codrops "Interactive 3D Mall Map" | [tympanus.net][S20] | Har qavat alohida inline SVG; ro'yxatdan do'kon tanlansa qavat ochiladi va pin chiqadi [S20] | Muallif "eksperimental" deydi [S20]; 3D bizga kerak emas |
| Telegram Mini App namunalari | [TON docs][S21], [tma-cafe][S22] | Telegram ichida katalog, kartochka, tema ranglari | Savdo markazi uchun tayyor Mini App topilmadi |

**Fikr (bizga olinadigan g'oyalar):**
- **Katalog:** Ro'yxat / Xarita almashtirgich va kategoriya filtri (Mall of America); biz qavat filtrini ham qo'shamiz (F2).
- **Xarita:** qavat bo'yicha ko'rish va tanlangan do'konni belgilash (Chadstone, Codrops) — F4, F5.
- **Dizayn:** premium, toza uslub; aksiyalar alohida bo'lim (Dubai Mall) — F1, F7.
- **Doiradan tashqari:** yo'l ko'rsatish (wayfinding) uchala xorijiy savdo markazida mobil ilova yoki SaaS orqali; bizda P2 (QR navigatsiya).
- **Farqlovchi nuqta:** yozuvdan mustaqil qidiruv + to'g'ri qavatda ochiladigan xarita + Telegram Mini App birgalikda.

---

## 2. Yangi o'zbek alifbosi va qidiruvni normallashtirish

### 2.1 Qonun nima deydi

**Faktlar:**
- **O'RQ-1184-son Qonun, 21.10.2026**: "Lotin yozuviga asoslangan o'zbek alifbosini joriy etish to'g'risida"gi Qonunga o'zgartirish.
  Qonunchilik palatasi 2026-07-07 da qabul qilgan, Senat 2026-09-10 da ma'qullagan [S42]; Prezident imzosi haqida yangilik [S10].
- Alifbo: 28 harf + 1 belgi (tutuq belgisi ʼ); **Sh → Ş, Ch → Ç, Oʻ → Ö, Gʻ → Ğ**; Ng alohida harf emas [S42][S9][S10].
- Kuchga kirish: **2027-yil 22-aprel** (rasmiy e'londan 6 oy keyin, 4-modda) [S42][S8].
- O'tish: eski harfli hujjatlar, pul va qimmatli qog'ozlar amalda qoladi; lavhalar yaroqsiz bo'lguncha ishlatiladi (2-modda);
  Vazirlar Mahkamasi 2 oy ichida amalga oshirish dasturini tasdiqlaydi (3-modda); yakuniy muddat belgilanmagan [S42].
- **õ** rasmiy alifboda yo'q: 2023-yilgi olimlar taklifida bo'lgan, qabul qilinmagan [S11].

### 2.2 Qidiruvga ta'sir qiluvchi yozuv farqlari

**Faktlar:**
- Kirill → lotin (1995 imlosi): ў→oʻ, ғ→gʻ, қ→q, ҳ→h, ш→sh, ч→ch, ё→yo, ю→yu, я→ya; **е** so'z boshida va unlidan keyin **ye**, aks holda e;
  **ц** unlidan keyin ts, aks holda s; ь tushib qoladi; ъ → ʼ [S12].
- Apostroflar: oʻ/gʻ uchun to'g'ri belgi **ʻ (U+02BB)**, tutuq belgisi **ʼ (U+02BC)**, lekin ko'p saytlar (davlat saytlari ham) ‘, ’ yoki
  oddiy ' ishlatadi [S12]. Bitta so'z kamida 5 xil apostrof bilan yozilishi mumkin.
- PostgreSQL `unaccent` qoidalarini Neon'da o'zgartirib bo'lmaydi va ular asosan Yevropa tillari uchun [S6]; `pg_trgm` (xato yozuvni
  topish) mavjud [S7][S27]. Bu faktlar baza tanlovidan qat'i nazar qidiruvni ilova kodida qilish foydasiga dalil.

### 2.3 Usul (dasturchi tasdiqlagan)

| Variant | Afzallik | Kamchilik |
|---|---|---|
| **1. Ilova kodida bitta `normalize()` + bazada `searchKey` maydoni (tanlandi)** | Sayt, bot va Mini App bitta funksiyadan foydalanadi, natijalar bir xil; unit test oson; harf qoidalarini to'liq boshqaramiz | Funksiyani o'zimiz yozib test qilamiz |
| 2. Faqat baza funksiyalari (`unaccent` va b.) | Kod kam | Kirill qoidalari (е→ye, ц) noqulay; qoidalarni o'zgartirib bo'lmaydi [S6] |
| 3. Tashqi qidiruv servisi (Algolia, Meilisearch) | Xato yozuvni ham topadi | 12 do'kon uchun ortiqcha; yana bir servis va kalit |

**Qoidalar (fikr, Build'da testlar bilan):**
- Yagona shakl: kichik harf → kirill lotinga → ş/ç/ğ/ö/õ → sh/ch/g/o → barcha apostrof turlari olib tashlanadi.
- Rus nomlari ham shu funksiyadan o'tadi (ikki tomon bir xil o'giriladi); щ, ы kabi rus harflari uchun qoida qo'shiladi.
- **Tartib:** 1) aynan mos (registr va apostrof turi tenglashtirilgandan keyin), 2) faqat normallashtirish orqali topilgan.
- Test misollari: do'kon / dokon / doʻkon / do‘kon / дўкон / dökon; sharf / şarf / шарф; nomida aynan "dokon" bor do'kon birinchi.
- Xato yozuv (typo) qidiruvi: P2.

---

## 3. Telegram: Mini App, bot va webhook xavfsizligi

### 3.1 Mini App

**Faktlar** [S1][S2]:
- Mini App oddiy veb-sahifa: `telegram-web-app.js` ulanganda `window.Telegram.WebApp` paydo bo'ladi.
- Ochish yo'llari: bot profilidagi "Main Mini App", menyu tugmasi, inline/klaviatura tugmasi, havola `t.me/<bot>/<app>?startapp=...`
  (`startapp` bilan masalan kerakli do'kon sahifasini ochish mumkin).
- Telegram tema ranglarini CSS o'zgaruvchilar (`var(--tg-theme-bg-color)` va b.) sifatida beradi; light/dark rejim; telefon chekkalari
  uchun `safeAreaInset`; sarlavhada `BackButton`; `openLink` (tashqi brauzer), `openTelegramLink` (Telegram havolasi).
- `initDataUnsafe` ga ishonib bo'lmaydi. Server `initData` ni tekshiradi: bot tokenidan `WebAppData` kaliti bilan HMAC-SHA256, natija
  `hash` bilan solishtiriladi, eski `auth_date` rad etiladi [S1][S2]. Bot tokenisiz Ed25519 imzo tekshiruvi ham bor [S2].

**Fikr:** bitta adaptiv sayt Telegram ichida ham ishlaydi; Telegram'da ochilganda tema, BackButton va safe-area qo'shiladi.
Xaridor ma'lumotlari ochiq, shuning uchun `initData` tekshiruvi foydalanuvchiga bog'liq so'rovlar paydo bo'lganda (P1: analitika,
ijarachi kabineti) o'sha kod bilan birga yoziladi.

### 3.2 Bot

**Faktlar:** TZ rasmiy Bot API, webhook va HTTPS ni talab qiladi (TZ 5-bo'lim). grammY `webhookCallback(bot, "express")` adapteriga ega [S37]
va Vercel'da webhook bilan ishlaydi [S5]. (Muqobil Python kutubxonasi aiogram 3 FastAPI bilan ishlatiladi [S26]; tanlanmadi.)

**Fikr:** bot alohida server emas, Express ilovasining bitta marshruti: bitta repo, bitta deploy, bitta baza.

### 3.3 Webhook xavfsizligi

**Faktlar (Bot API [S50]):**
- Webhook faqat HTTPS; portlar 443, 80, 88, 8443.
- `setWebhook` da `secret_token` (1–256 belgi: A–Z, a–z, 0–9, `_`, `-`) berilsa, Telegram uni har so'rovda
  `X-Telegram-Bot-Api-Secret-Token` sarlavhasida yuboradi.
- 2XX bo'lmagan javobda Telegram qayta yuboradi, keyin to'xtaydi; `drop_pending_updates` navbatni tozalaydi.

**Fikr:** `secret_token` va bot tokeni faqat `.env` da (`.env.example` da bo'sh); sarlavha mos kelmasa 401; javob tez qaytariladi;
bir xil `update_id` ikki marta kelsa zarar qilmaydigan handlerlar.

---

## 4. Interaktiv SVG qavat xaritasi

**Faktlar:** TZ: "qavat rejasidan SVG poligonlar, har zona `store_id` bilan bog'lanadi" (TZ 5-bo'lim).

| Usul | Afzallik | Kamchilik | Manba |
|---|---|---|---|
| **A. Inline SVG + zoom kutubxonasi (tanlandi)** | Har zona DOM elementi: bosish, rang berish, CSS bilan belgilash oson; fayl kichik | Zonalarni qo'lda chizish | [S20][S24] |
| B. Leaflet `CRS.Simple` (rejani "xarita" sifatida) | Tayyor zoom/pan | Geografik xarita kutubxonasi, bizga ortiqcha | [S25] |
| C. Mappedin kabi SaaS | 3D, yo'l ko'rsatish | Pullik, vendorga bog'lanish, kam o'rgatadi | [S19] |
| D. Canvas | Juda ko'p zonada tez | Bosishni aniqlash va accessibility qo'lda | fikr |

Zoom kutubxonalari: `svg-pan-zoom` (BSD-2; sensorli pan bor, pinch uchun qo'shimcha handler kerak) [S24]; `react-zoom-pan-pinch`
(MIT, faqat React uchun) [S23] — React ishlatmaganimiz uchun tanlanmadi.

**Fikr:** 2 qavat uchun SVG Figma yoki Inkscape da chiziladi, har zonaga `id`; bazada do'kon ↔ zona bog'lanadi; SVG Handlebars partial
sifatida serverda sahifaga qo'yiladi, zoom va bosish `@panzoom/panzoom` (Planning'da `svg-pan-zoom` o'rniga tanlandi, `decisions.md`) + oz TypeScript. Admin zonani ro'yxatdan tanlaydi (brauzerda chizish P2).

---

## 5. Stack tanlovi: solishtirish

Dasturchi tajribasi: Node.js, Express.js, TypeScript, MongoDB, Mongoose, JWT, Handlebars; React asoslari (ancha unutilgan); SQL yo'q.

### 5.1 Ilova arxitekturasi

| Mezon | **Express + TS + Handlebars (tanlandi)** | Express API + React SPA | Next.js (full-stack) | Python: FastAPI + aiogram (Render'da) |
|---|---|---|---|---|
| Dasturchi biladimi | Ha, hammasi | Express ha, React unutilgan | Yo'q (App Router, Server Components — yangi) | Yo'q |
| Loyiha qismlari | 1 ilova: sahifalar, admin, API, bot | 2 qism, ikki build | 1 ilova | 2 til (JS + Python) |
| SEO (TZ talabi) | Yaxshi (server render) | Zaif (sahifa brauzerda yig'iladi) | Yaxshi (SSR) | Qo'shimcha ish |
| Interaktivlik (xarita, jonli qidiruv) | Vanilla TS, ko'proq qo'lda ish | Qulay | Qulay | — |
| Hosting | Vercel, sozlamasiz [S36] | Vercel | Vercel [S3] | Render Free: 15 daqiqada uxlaydi, ~1 daqiqada uyg'onadi; bepul Postgres 30 kunda o'chadi [S13] |
| 7 kunlik xavf | **Past** | O'rta | O'rta–yuqori | Yuqori |

Qo'shimcha faktlar: Express 5.1 npm'da standart versiya [S38]. TZ "Next.js/React **yoki teng quvvatli** texnologiya, SEO uchun serverda
render" deydi — Handlebars server render bu talabni bajaradi. Next.js tanlanganda 2026-12-15 dagi xavfsizlik tuzatishlari sababli kamida
16.5.2 versiya kerak bo'lardi [S29]. Supabase (baza + auth) ham ko'rildi: bepul loyiha bir hafta faolsiz bo'lsa pauza qilinadi [S28].

**Handlebars va EJS:** talablar uchun farqi yo'q, ikkalasi ham serverda render qiladi; Handlebars "logikasiz" shablon. Tanish bo'lgani uchun Handlebars.

### 5.2 Baza: MongoDB yoki PostgreSQL

| Mezon | **MongoDB Atlas + Mongoose (tanlandi)** | PostgreSQL (Neon) |
|---|---|---|
| Dasturchi biladimi | Ha | Yo'q |
| Bizning ma'lumot (do'kon → kategoriya, qavat, zona; aksiya → do'kon; audit log) | `ref` + `populate` bilan yetarli | Jadval va foreign key bilan tabiiy |
| Qidiruv | Ilova kodidagi `normalize()` (2.3) — bazaga bog'liq emas | Xuddi shunday |
| Bepul reja | 0.5 GB (8-bo'lim) [S39] | 1 GB, 100 CU-soat/oy, 5 daqiqada uxlaydi [S4] |
| Kelajak (marketplace, buyurtma, to'lov) | Ishlaydi, sxema intizomi Mongoose orqali (fikr) | Ko'p bog'langan ma'lumot uchun kuchliroq (fikr) |

**Fikr:** 12 do'kon, 2 qavat va 7 kun uchun MongoDB yetadi va vaqt tejaydi. Kelajak uchun baza bilan ishlash alohida qatlamga
(repository/service) ajratiladi. SQL — bilim bo'shlig'i, keyingi portfolio loyihasida maqsadli o'rganiladi (AGENTS.md 4-bo'lim).

---

## 6. Admin xavfsizligi: kirish va audit log

### 6.1 Kirish (autentifikatsiya)

**Faktlar:**
- OWASP parolni birinchi navbatda **Argon2id** (kamida m=19 MiB, t=2, p=1) bilan xeshlashni tavsiya qiladi; bcrypt faqat eski tizimlar
  uchun (work factor ≥10, parol 72 bayt bilan cheklanadi) [S43].
- JWT: `alg: none` rad etiladi, algoritm aniq ko'rsatiladi, muddat qisqa; bekor qilish uchun `jti` bo'yicha denylist [S44].
- `rate-limiter-flexible` urinishlar hisoblagichini MongoDB'da saqlay oladi (mongoose bilan, TTL indeks eski yozuvlarni o'chiradi) [S45].
- Vercel'da baza ulanishi so'rov handler'idan tashqarida yaratiladi va `attachDatabasePool()` bilan ulanadi (MongoDB ham qo'llanadi) [S40].

**Fikr (MVP):**
- Bitta Admin akkaunti seed skript bilan yaratiladi; bazada faqat Argon2id xesh.
- Login → JWT (HS256, 8 soat) `httpOnly; Secure; SameSite=Lax` cookie'da; chiqishda cookie o'chiriladi; denylist P1.
- Login'da rate limit (masalan 15 daqiqada 5 urinish). Hisoblagich MongoDB'da, chunki Vercel'da bir nechta nusxa ishlashi mumkin va
  xotiradagi hisoblagich ular orasida umumiy bo'lmaydi.
- CSRF: `SameSite` cookie + POST formalar; aniq usul Planning'da.
- AGENTS.md 7-bo'lim: auth kodi ishga tushirilishidan oldin mustaqil review qilinadi.

### 6.2 Audit log

**Faktlar (OWASP Logging Cheat Sheet [S49]):** har yozuvda qachon, qayerda, kim, nima; parol, token, session ID, ulanish satri va kalitlar
logga yozilmaydi; loglar o'zgartirishdan himoyalanadi.

**Fikr (decisions.md dagi "oddiy audit log" bilan mos):** alohida `auditLogs` kolleksiyasi: `adminId`, `action`
(create/update/delete/deactivate/login), `entityType`, `entityId`, `entityName`, `createdAt`. Ilova faqat qo'shadi va o'qiydi, tahrir va
o'chirish yo'q. Yozuv o'zgarish qilingan service funksiyasining o'zida yoziladi. Eski/yangi qiymat (diff) P1.

---

## 7. Rasmlarni saqlash

**Faktlar:**
- Vercel Hobby'da funksiyaga so'rov tanasi **4.5 MB** gacha; 20 MiB faqat Pro/Enterprise (beta) [S46][S47].
- Katta fayllar uchun tavsiya: brauzerdan to'g'ridan-to'g'ri Blob'ga yuklash, server faqat ruxsat tokeni beradi [S47].
- Vercel Blob va Atlas limitlari: 8-bo'lim.

**Fikr:** rasmlar Vercel Blob'da (public), bazada faqat URL (rasm bazada 0.5 GB ni tez tugatadi). Admin yuklashdan oldin rasm brauzerda
kichraytiriladi (masalan 1600 px, WebP); server tur (jpeg/png/webp) va hajmni (≤ 2 MB) tekshiradi. ~100 rasm 1 GB ga bemalol sig'adi.
Muqobil: Cloudinary — yana bir servis va kalit; limitlari tekshirilmadi.

---

## 8. Hosting va bepul limitlar

**Tanlangan servislar (faktlar, 2026-12-20):**

| Servis | Bepul reja limiti | Bizga ta'siri | Manba |
|---|---|---|---|
| Vercel Hobby: shartlar | "Faqat **shaxsiy yoki notijorat** foydalanish"; "notijorat" ta'rifi berilmagan | Portfolio uchun mos; real mijoz uchun pullik reja | [S51] |
| Vercel Hobby: funksiyalar | 1M chaqiruv, 4 CPU-soat, 360 GB-soat xotira, 100 GB trafik oyiga; funksiya maks. 300 s; log 1 soat; limitdan oshsa 30 kun kutish | Demo uchun yetarli | [S3] |
| Vercel: so'rov hajmi | 4.5 MB | Rasm yuklash (7-bo'lim) | [S46][S47] |
| Vercel Blob | 1 GB, 10K oddiy / 2K yuklash operatsiyasi, 10 GB trafik oyiga; oshsa 30 kun blok, pul olinmaydi | ~100 rasm uchun yetarli | [S48] |
| MongoDB Atlas M0 | 0.5 GB, 500 ulanish, 100 op/s, 7 kunda 10 GB trafik; 30 kun ulanishsiz pauza; backup yopiq preview | Yetarli | [S39] |
| Telegram Bot API | Bepul; webhook HTTPS, port 443/80/88/8443 | Vercel HTTPS (443) mos | [S50] |

**Ko'rib chiqilgan, tanlanmagan:** Neon Free (1 GB, 5 daqiqada uxlaydi) [S4]; Render Free (15 daqiqada uxlaydi, Postgres 30 kunda
o'chadi) [S13]; Supabase Free (bir hafta faolsizlikda pauza) [S28].

**Deploy bo'yicha ikki eslatma (faktlar):** Vercel Express ilovasini bitta funksiya sifatida ishga tushiradi, statik fayllar `public/` dan
beriladi va `express.static()` e'tiborga olinmaydi [S36]; shablon fayllarga yo'l `path.join(process.cwd(), ...)` bilan quriladi, aks holda
deploy'da `ENOENT` xatosi chiqishi mumkin [S41].

---

## 9. AI modellar / API lar

MVP da AI funksiya yo'q (PRD). Tashqi API: faqat Telegram Bot API (bepul) [S1][S50].

---

## 10. Tavsiya va keyingi qadamlar (fikr, fakt emas)

1. **Stack:** Express 5 + TypeScript + Handlebars + MongoDB Atlas + JWT (`httpOnly` cookie) + grammY, Vercel Hobby'da (dasturchi tanladi).
2. **Mini App:** shu adaptiv sayt; Telegram ichida tema, BackButton, safe-area.
3. **Xarita:** qo'lda chizilgan inline SVG + `@panzoom/panzoom` (Planning'da `svg-pan-zoom` o'rniga, sabab `decisions.md`).
4. **Qidiruv:** `normalize()` + `searchKey`, aynan mos birinchi; Ş Ç Ö Ğ, kirill va apostrof variantlari testlar bilan tekshiriladi.
5. **Xavfsizlik:** Argon2id, login rate limit, webhook `secret_token`, faqat qo'shiladigan audit log, sirlar faqat `.env` da.
6. **Deploy erta:** 1-stage oxirida oddiy sahifa va bot Vercel'da; Telegram'da telefondan har kuni sinov.
7. **Keyingi faza (Planning):** ARCHITECTURE (ma'lumot modeli, oqimlar), STAGES (7 kunga bo'lingan bosqichlar), README.

---

## Atamalar lug'ati

| Atama | Qisqa tushuntirish |
|---|---|
| SEO | Sayt Google kabi qidiruv tizimlarida topilishi uchun qilinadigan ishlar |
| Server render (SSR) | HTML sahifa serverda tayyorlanib yuboriladi; qidiruv tizimlari mazmunni darhol ko'radi |
| SPA | Sahifa brauzerda JavaScript orqali yig'iladi; SEO uchun qo'shimcha ish kerak |
| Serverless / Vercel Function | Kod doim ishlab turgan serverda emas, so'rov kelganda ishga tushadigan funksiyada ishlaydi |
| Cold start / "uxlash" | Uzoq so'rov bo'lmasa servis to'xtaydi; keyingi so'rov uni qayta yoqguncha kechikadi |
| Webhook | Telegram yangi xabarni o'zi bizning serverga yuboradi (biz so'rab turmaymiz) |
| `secret_token` | Webhook so'rovi haqiqatan Telegram'dan kelganini tekshirish uchun maxfiy so'z |
| `initData`, HMAC | Mini App foydalanuvchi ma'lumoti va uning imzosi; HMAC — bot tokeni bilan imzoni tekshirish usuli |
| JWT | Kim kirganini bildiruvchi imzolangan token |
| `httpOnly` cookie | Sahifadagi JavaScript o'qiy olmaydigan cookie; tokenni XSS hujumidan himoya qiladi |
| Argon2id | Parolni xavfsiz xeshlash algoritmi (OWASP birinchi tavsiyasi) |
| Rate limiting | Ma'lum vaqtda urinishlar sonini cheklash (masalan parolni tanlab topishga qarshi) |
| CSRF | Foydalanuvchi bilmagan holda uning nomidan so'rov yuborish hujumi |
| Normallashtirish, `searchKey` | Matnni yagona shaklga keltirish (dökon, do'kon, дўкон → dokon); natija bazada `searchKey` sifatida saqlanadi |
| Inline SVG | HTML ichiga qo'yilgan vektor rasm; har bir shakli alohida bosiladigan element |
| SaaS, vendor lock-in | Obuna bilan ishlatiladigan tayyor servis; undan chiqib ketish qiyinligi |
| CDN | Statik fayllarni foydalanuvchiga yaqin serverlardan tez yetkazuvchi tarmoq |
| Audit log | Kim, nima, qachon o'zgartirganini qayd etuvchi jurnal |

---

## Manbalar

Barcha manbalar 2026-12-20 da tekshirilgan. Raqamlar (S1–S51) matndagi belgilarga mos.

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
