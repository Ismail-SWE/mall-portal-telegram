# Rivojlanish bosqichlari (Stages)

| | |
|---|---|
| **Faza** | 3 — Planning (Build fazasida shu reja bo'yicha ishlanadi) |
| **Sana** | 2026-12-20 (v2: mustaqil audit bo'yicha yangilandi) |
| **Muddat** | 2026-12-27, 23:59 (Toshkent vaqti) |
| **Holat** | Dasturchi tasdiqlagan (2026-12-20) |

**Qisqacha.** 6 bosqich, 7 kun, `0.1.0` dan `1.0.0` gacha (`0.x` ishlab chiqish versiyalari, `v1.0.0` MVP relizi).
Tartib xavflarga qarab: **1-kuni server, baza, sahifa va Telegram birgalikda ishlashini isbotlaymiz**, keyin xaridor portali
va xarita (loyihaning yuragi), keyin admin va audit, keyin bot va Mini App, oxirgi kuni yangi funksiya yo'q, faqat sinov va topshirish.
Bitta odam ishlayotgani uchun 25-dekabr ikki to'liq kun emas: ertalab admin yakuni, kunduzi bot boshlanadi.

### Har bosqich oxirida (reliz tartibi, ARCHITECTURE 9.3)
1. `VERSION` va `CHANGELOG.md` yangilanadi, `TODOS.md` da bajarilganlar `## Done` ga, `README.md` hozirgi holatga moslanadi.
2. Testlar lokalda o'tadi; dasturchi `python3 scripts/docs_check.py` → OK.
3. Dasturchi tasdiqlagach: commit va push → GitHub Actions testlari → Vercel deploy (Deployment Checks).
4. Jonli `/health` **aynan shu versiyani** qaytaradi, qo'lda sinov (telefon ham).
5. Shundan keyin **o'sha commitga** `git tag -a vX.Y.Z` va `git push --tags`.
6. AI 1–2 ta tekshiruv savoli beradi; topilgan xatolar `docs/lessons.md` ga.

| Stage | Versiya | Kun | Natija |
|---|---|---|---|
| 1. Skelet, baza, erta deploy va Telegram | 0.1.0 | 21-dek (Du) | Vercel'dagi sahifa Atlas'dan bitta do'konni o'qiydi va u telefonda Telegram ichida ochiladi |
| 2. Xaridor portali va qidiruv | 0.2.0 | 22-dek (Se) | Bosh sahifa, katalog, kartochka, aksiyalar, uz/ru, yozuvdan mustaqil qidiruv |
| 3. Interaktiv xarita | 0.3.0 | 23-dek (Ch) | 2 qavatli SVG xarita, pinch-zoom, 24/24 do'kon to'g'ri zonada |
| 4. Admin panel va audit log | 0.4.0 | 24-dek (Pa) – 25-dek ertalab (Ju) | Xavfsiz kirish, CRUD, rasm, audit (tranzaksiya bilan), review |
| 5. Telegram bot va Mini App | 0.5.0 | 25-dek kunduzi – 26-dek (Sh) | Xaridor boti, Mini App, haqiqiy telefonda sinov |
| 6. Sinov va reliz | 1.0.0 | 27-dek (Ya) | Faqat tuzatishlar, yakuniy sinov, hujjatlar, topshirish |

---

## Stage 1 — Skelet, baza, erta deploy va Telegram · 0.1.0 · 21-dekabr

**Maqsad:** kun oxirida jonli havolada Atlas'dagi bitta demo do'kon sahifasi ochiladi va telefonda botga `/start` yuborib,
tugma orqali shu sahifa Telegram ichida ochiladi. Bu bitta sinov server, baza, shablonlar va Telegram ulanishini birga tekshiradi.

**Vazifalar (shu tartibda):**
- [x] `package.json` (`engines.node`, `"type": "module"`), TypeScript strict, papkalar (ARCHITECTURE 8), skriptlar: `dev`, `build`, `typecheck`, `test`, `test:unit`
- [x] `src/app.ts` (`export default app`) va `src/dev.ts`; marshrut tartibi (ARCHITECTURE 4): `/health`, `/uz`, `/ru`, `/` → yo'naltirish, 404, xato sahifasi (503 "xizmat vaqtincha ishlamayapti")
- [x] `config/env.ts` (har imkoniyat o'z o'zgaruvchilari), `.env.example` (bo'sh qiymatlar)
- [x] `db.ts`: qayta ishlatiladigan ulanish, xatoda qayta urinish, 5 s timeout; `/health`: baza ishlasa 200 `{status:"ok",version,commit,db:"ok"}`, bo'lmasa 503 `{status:"degraded",...,db:"down"}` (`commit` = `VERCEL_GIT_COMMIT_SHA`)
- [x] Atlas: alohida loyiha, `mohirmall` va `mohirmall_dev` bazalari, har biri uchun alohida foydalanuvchi (faqat o'z bazasida `readWrite`); jonli env haqiqiy Atlas akkauntiga ulanganini tekshirish; tarmoq ruxsati `0.0.0.0/0` vaqtinchalik demo sozlamasi sifatida (ARCHITECTURE 9.1)
- [x] Barcha Mongoose modellari, indekslar (shu jumladan `{floorId, zoneId}` partial unique)
- [x] Barqaror ID lar: 2 qavat × 7 zona (`z-1-01`…`z-2-07`), 12 do'kon, 5 kategoriya
- [x] `scripts/seed.ts`: upsert, `$setOnInsert`, hech narsani o'chirmaydi; jonli bazaga avtomatik seed yo'q, qo'lda seed oldidan `mongodump`; zaxiradan tiklash sinab ko'riladi va DEPLOY.md ga yoziladi; `searchText`/`searchKey` hozircha oddiy kichik harf bilan (Stage 2 da `search:reindex`)
- [x] Bitta oddiy sahifa: `/uz/stores/:slug` (nom va rasm), `vercel.json` `includeFiles`; ma'lumot bazadan kelishini isbotlash: Atlas'da test yozuvni tahrirlab, jonli sahifada o'zgarishni ko'rish
- [x] Vitest + Supertest + `MongoMemoryReplSet`; testlar: `/health`, marshrut tartibi (`/health` ≠ til, `/xx` → 404), seed ikki marta ishlatilganda 12/5/2 qoladi
- [x] **Atlas tranzaksiya testi (1-kun):** demo do'kon telefoni va sinov jurnal yozuvi bitta tranzaksiyada; ikkinchi urinishda jurnal yozuvi ataylab yiqitiladi; telefon o'zgarmay qolishi va ortiqcha jurnal yozuvi bo'lmasligi kerak (Atlas Free'da ishlamasa, Stage 4 dan oldin qaror: ARCHITECTURE 5.2)
- [x] GitHub Actions `test.yml`; Vercel loyihasi, production env, Deployment Checks; **amalda tekshirish:** ataylab yiqiladigan test bilan push qilish: production URL oldingi versiyada qolishi kerak (Vercel Git commit ID ni `/health` `commit` bilan solishtirish). Ishlamasa zaxira yo'l: production domenlarni avtomatik biriktirishni o'chirish va CI yashil bo'lgach qo'lda "Promote" (ARCHITECTURE 9.2, `decisions.md` ga)
- [x] Ikki bot (BotFather): production va dev; `POST /bot/webhook` (secret tekshiruvi); `/start` → `web_app` tugmasi bilan demo do'kon sahifasi; `scripts/set-webhook.ts` (`getWebhookInfo` bilan)
- [x] Webhook internetga chiqishidan oldin qisqa mustaqil review
- [x] `trust proxy` sozlamasi: Vercel'da haqiqiy IP to'g'ri o'qilishini tekshirish
- [x] `docs/DEPLOY.md` birinchi versiyasi: deploy, env ro'yxati, webhook, rollback va uning chegaralari (ARCHITECTURE 9.4)

**Tayyor (Definition of Done):**
- [x] Jonli `/health` 200, `version: 0.1.0`, `commit`, `db: ok`; baza uzilganda 503 (test)
- [x] Atlas tranzaksiya testi o'tdi (yoki qaror yozildi)
- [x] Jonli havolada Atlas'dan o'qilgan demo do'kon nomi va rasmi ko'rinadi; CSS va JS fayllari alohida so'rovda 200
- [x] Telefonda `/start` → tugma → shu sahifa Telegram ichida ochiladi
- [x] Secret'siz webhook so'rovi 401 (test)
- [x] Repoda sir yo'q, `.env.example` to'liq
- [x] VERSION = 0.1.0, CHANGELOG, `git tag -a v0.1.0`

**Izoh (0.1.0):** `build` skripti qo'shilmadi (`decisions.md`, 2026-12-22); bu bosqichda JS fayli yo'q, faqat CSS va rasm tekshirildi.

**Kechikish belgisi:** kun oxirida Atlas'dan o'qiydigan jonli sahifa ishlamasa, dizayn kutadi: ertasi kuni avval ulanish va deploy
tuzatiladi (ARCHITECTURE 9 dagi "qayerda uzildi" tartibi bilan).

---

## Stage 2 — Xaridor portali va qidiruv · 0.2.0 · 22-dekabr

**Maqsad:** xaridor saytda do'konni topadi, kartochkasini va aksiyalarni ko'radi; o'zbek va rus tilida.

**Vazifalar:**
- [x] `lib/normalize.ts` (`simplify`, `normalize`) + **avval testlar** (ARCHITECTURE 10), keyin `npm run search:reindex`
- [x] `searchService`: kategoriya va qavat filtri bilan; aynan mos birinchi, takrorsiz
- [x] Tartib darajalari: to'liq nom aynan → nom/so'z boshi → ichida; har darajada aynan mos oldin. "Nur" so'rovida "Nur" "Nuron" dan oldin (test); 12 do'kon `search:reindex` dan keyin tekshiriladi
- [x] `lib/tashkentTime.ts` va `promotionService.activeFilter()` + chegara testlari (ARCHITECTURE 3.6)
- [x] Bosh sahifa (F1), katalog + filtrlar URL'da (F2), kartochka (F6), aksiyalar (F7, F8), Biz haqimizda
- [x] Avval oddiy qidiruv formasi bilan to'liq ssenariy; keyin jonli qidiruv (`/api/search`, bir xil filtrlar, debounce, `AbortController`)
- [x] Rate limit: `/api/search` (60/daq IP) va katalog qidiruvi
- [x] `/api/search` jonli chiqishidan oldin qisqa mustaqil review (kirish tekshiruvi, rate limit, so'rov parametrlari)
- [x] `i18n/uz.json`, `ru.json`; til almashtirgich shu sahifa va filtrlarni saqlaydi (F13)
- [x] Mobil-birinchi CSS (360 px), `<title>`, meta description, `hreflang`
- [x] Dizayn, 1-qism (`decisions.md`, 2026-12-23): logo, to'q zumrad rang, Manrope shrifti, telefonda pastki menyu, har do'konga alohida rasm, bosh sahifa va katalog, natijada do'kon aksiyasi, chegirma belgisi va qolgan kun, Open Graph
- [x] Dizayn, 2-qism: do'kon, aksiyalar va Biz haqimizda sahifalari
- [x] 3D rasmlar: bosh sahifada Mohir Mall binosi, 12 do'konning har biriga bittadan vitrina rasmi (`decisions.md`, 2026-12-23)
- [x] Harakat: karusellar, GSAP bilan paydo bo'lish, bosh sahifa videosi, pauza tugmasi (`decisions.md`, 2026-12-23)
- [x] Telefon `tel:` va Telegram havolalari bir bosishda; bo'sh natija holati va "filtrni tozalash"

**Tayyor:**
- [x] PRD 9.1 dagi F3 qidiruv misollari va "Nur"/"Nuron" tartibi testda o'tadi, aynan mos birinchi
- [x] Bosh sahifadan istalgan do'kon kartochkasiga ≤ 3 bosish (qo'lda)
- [x] Aksiya chegara testlari o'tadi
- [ ] 360 px telefonda barcha sahifalar qulay, yon tomonga chiqmaydi (jonli havola, haqiqiy telefon)
- [x] VERSION = 0.2.0, CHANGELOG, README skrinshotlari, `git tag -a v0.2.0`

---

## Stage 3 — Interaktiv xarita · 0.3.0 · 23-dekabr

**Maqsad:** xaridor qavatni tanlaydi, xaritani kattalashtiradi, do'konni bosadi; katalogdan tanlangan do'kon to'g'ri qavatda belgilanadi.

**Vazifalar:**
- [ ] **Kun boshida** oddiy to'rtburchak SVG bilan `@panzoom/panzoom` ni telefonda sinash: pan, pinch, bitta bosish, sahifani surish
- [x] 2 qavatning SVG rejasi, zona ID lari Stage 1 dagi ro'yxat bilan aynan bir xil; lift, eskalator, kirish belgilari
- [x] `/{uz,ru}/map?floor=&store=`: server to'g'ri qavat va zonani render qiladi; zid parametrlar va noma'lum do'kon qoidalari (ARCHITECTURE 4.1)
- [x] `public/js/map.js`: panzoom, ± va "boshlang'ich holat" tugmalari, tanlangan zonada belgi (yaqinlashish yo'q, `decisions.md`), zona bosilganda qisqa kartochka
- [x] Telefondagi pastki menyuga Xarita bo'limi
- [x] Katalogdagi "Xaritada" tugmasi (kartada joyi tayyor: havola kartani o'rab turmaydi) va kartochkadagi "Xaritada ko'rish" (F5)
- [x] Qavat qo'lda almashtirilganda `store` parametri olib tashlanadi (ARCHITECTURE 5.6); A11 matni (aksiya 00:00 gacha) sahifada to'g'ri
- [x] Accessibility: zonalar klaviatura bilan, ko'rinadigan fokus, `aria-label`; xarita ostida qavatdagi do'konlar ro'yxati
- [x] `tests/fixtures/map-zones.ts`: 24 juftlik qo'lda yozilgan; test har do'kon uchun aynan bitta to'g'ri zona

**Tayyor:**
- [x] 24/24 do'kon testi o'tadi; noma'lum do'kon hech qaysi zonani belgilamaydi
- [ ] Telefonda pinch-zoom va pan ishlaydi
- [x] VERSION = 0.3.0, CHANGELOG, README skrinshoti
- [x] Jonli saytda tekshirish va `git tag -a v0.3.0`

**Kechikish belgisi:** 23-dekabr oxirida 24/24 chiqmasa, oddiy to'rtburchak zonalar bilan yakunlanadi, chiroyi Stage 6 da (agar vaqt bo'lsa).

---

## Stage 4 — Admin panel va audit log · 0.4.0 · 24-dekabr – 25-dekabr ertalab

**Maqsad:** admin xavfsiz kiradi va kontentni boshqaradi; har o'zgarish va uning audit yozuvi birga saqlanadi.

**Vazifalar (avval bitta o'zgarishni oxirigacha, keyin qolganlarini shu usulda):**
- [x] `scripts/seed-admin.ts` (Argon2id)
- [x] Login / logout: JWT cookie + `sessionVersion`, rate limit (email 5/15 daq, IP 20/15 daq), avval audit keyin cookie
- [x] `requireAdmin`, qat'iy `Origin` tekshiruvi (yo'q, `null` yoki begona rad etiladi; login faqat Origin bilan), CSRF middleware: noto'g'ri token 403 va ma'lumot o'zgarmaydi (test)
- [x] `withAudit()` tranzaksiya yordamchisi + **bitta** do'konni tahrirlash oxirigacha (forma, validatsiya, audit, test)
- [x] Qolgan CRUD: do'konlar (bo'sh zona tanlash), kategoriyalar, aksiyalar (ikki tur, sana tekshiruvi, ixtiyoriy chegirma foizi 1–90), qavatlar (nom va zona yorliqlari, #18), savdo markazi sozlamalari
- [x] O'chirish qoidalari: do'koni bor kategoriyani o'chirib ham, faolsizlantirib ham bo'lmaydi; aksiyasi bor do'kon o'chirilmaydi; faolsizlantirish / qayta yoqish (zona band bo'lsa yangi zona kerak)
- [x] Telefon, Telegram, URL lar uchun normallashtirish va ruxsat etilgan domenlar
- [ ] Rasm yuklash (keyinga qoldirildi, hozir tayyor rasmlardan tanlanadi, `decisions.md`, 2026-12-25): auth → Origin → multer (1 fayl, ≤ 2 MB) → CSRF → `sharp` metadata bilan haqiqiy dekodlash (≤ 4000×4000 px) → Blob; xatoda yangi fayl o'chiriladi (`sharp` muammo qilsa: tayyor demo rasmlardan tanlash)
- [x] `/admin/audit` sahifasi
- [x] Testlar (ARCHITECTURE 10: admin, audit tranzaksiyasi, zona bandligi, F12; upload hozircha yo'q) + 25-do'kon, bitta zonaga ikki parallel so'rov, faolsizlantirish → boshqasini joylash → qayta yoqish (yangi zona talab qilinadi)
- [x] Admin uchun qisqa yo'riqnoma `docs/ADMIN_GUIDE.md` shu stage davomida yoziladi
- [x] **Mustaqil review**: auth, CSRF (upload hali yo'q); topilganlar tuzatiladi va `docs/lessons.md` ga

**Tayyor:**
- [x] Admin bo'sh zonaga 25-do'konni qo'shadi → sayt va xaritada keyingi so'rovda ko'rinadi
- [x] Jonli saytda F12 (4-stage): admin telefonni o'zgartiradi → baza, audit, sayt; Telegram ichida qayta ochilgan sahifada yangi raqam (bot handler hali yo'q bo'lsa, qo'lda ochilgan havola)
- [x] Audit ataylab yiqitilganda o'zgarish saqlanmaydi (test)
- [x] Logout'dan keyin eski cookie ishlamaydi
- [x] VERSION = 0.4.0, CHANGELOG, README, `git tag -a v0.4.0`

**Kechikish belgisi:** 25-dekabr tushgacha admin tugamasa, rasm yuklash o'rniga **tayyor demo rasmlardan tanlash** (Blob keyin);
PRD F11 qabul mezoni ochiq o'zgartiriladi. Login, audit va CSRF qisqartirilmaydi.

---

## Stage 5 — Telegram bot va Mini App · 0.5.0 · 25-dekabr kunduzi – 26-dekabr

**Maqsad:** xaridor Telegram'dan chiqmasdan do'kon, aksiya, manzil va ish vaqtini topadi; "Xaritada ko'rish" Mini App'ni to'g'ri qavatda ochadi.

**Vazifalar:**
- [x] Bot menyusi: Do'kon topish (matn bilan qidirish **yoki kategoriya tanlash**), Aksiyalar, Qavatlar xaritasi, Biz haqimizda, Manzil va ish vaqti, Bog'lanish, Til
- [x] Do'kon xabari: rasm, tavsif, qavat, telefon, Telegram + `web_app` tugmasi (to'liq HTTPS URL, tanlangan til bilan)
- [x] `botChats` (faqat `chatId`, `lang`, `lastActiveAt`): TTL indeks 180 kun, `lastActiveAt` 24 soatda bir marta yangilanadi, "Ma'lumotimni o'chirish" tugmasi va `/delete`, bloklanganda o'chirish
- [x] BotFather: menyu tugmasi va Main Mini App = production URL
- [x] `client/telegram.ts`: `ready()`, `expand()`, Telegram panellari sahifa rangida, safe-area, `BackButton` (ikki holat, ARCHITECTURE 5.5)
- [x] `helmet` CSP: Telegram SDK va Blob domeni; oddiy brauzer va Telegram'da rasm va xarita ko'rinadi
- [x] Bot matnlari uz/ru
- [x] `/uz/help`, `/ru/help`, `sitemap.xml`, `robots.txt` 26-dekabrgacha tayyor (Stage 6 da faqat tekshiriladi)
- [x] Testlar: bot handler'lari (qo'lda yaratilgan update bilan), webhook secret, qidiruv natijasi sayt bilan bir xil, `/delete`, TTL indeks mavjudligi
- [x] Qisqa mustaqil review: bot handler'lari

**Tayyor:**
- [ ] Haqiqiy telefonda, shaxsiy chatda: til, kategoriya, qidiruv ("şarf", "дўкон"), aksiyalar, aloqa, manzil, ish vaqti, xarita
- [ ] Mini App menyudan va aniq do'kondan ochiladi; yorug' va qorong'i Telegram'da ham saytning o'z ranglari turadi; to'g'ridan-to'g'ri xaritadan "Orqaga" Telegram'da to'g'ri ishlaydi
- [ ] `/delete` yozuvni o'chiradi va bot standart tilga qaytadi; `botChats` da faqat `chatId`, `lang`, `lastActiveAt` bor
- [x] F12 (5-stage): bitta do'kon bilan bot javobi, sayt va Mini App bir xil raqamni ko'rsatadi (real telefonda birga); chat ID lar skrinshot va logda ko'rinmaydi
- [x] VERSION = 0.5.0, CHANGELOG, README (bot havolasi, skrinshotlar), `git tag -a v0.5.0`

**Kechikish belgisi:** vaqt bezak va jonli qidiruvdan tejaladi. Kategoriyalar, panel ranglari va "Orqaga" tugmasi **qisqartirilmaydi** (F9, F10 qabul mezoni).

---

## Stage 6 — Sinov va reliz · 1.0.0 · 27-dekabr

**Maqsad:** topshirishga tayyor: jonli havola ishlaydi, hujjatlar to'liq. **Yangi funksiya yo'q.** (Faza 5 Ship bilan birga.)

**Vazifalar:**
- [x] PRD 9.1 dagi 15 ta P0 qabul jadvali bo'yicha yakuniy sinov; dalillar PRD 9.2 da (telefonda kutilayotganlari o'sha yerda belgilangan)
- [ ] Kirilmagan telefondan: ikki til, 360 px, xarita, telefon, Telegram, aksiyalar, Mini App
- [x] Demo kuni kamida bitta faol umumiy va bitta faol do'kon aksiyasi borligini tekshirish
- [x] Mobil Lighthouse o'lchovi (maqsad ≥ 80): jonli saytda 99–100; rasmlar siqilgan, `loading="lazy"`
- [x] `sitemap.xml`, `robots.txt`, `/help` sahifalari va admin yo'riqnomasi: faqat tekshirish (Stage 4–5 da qilingan)
- [x] Jamoat endpoint'lari (`/api/search`, login, `/bot/webhook`) uchun rate limit tekshiruvi va reliz oldidan qisqa mustaqil review (AGENTS 7); topilganlar `docs/lessons.md` ga
- [ ] Tag faqat aynan shu commit jonli havolada tekshirilgandan keyin qo'yiladi
- [ ] `docs/DEPLOY.md`: rollback'ni amalda sinab ko'rish
- [x] README: jonli havola, bot, skrinshotlar, haqiqiy ishga tushirish buyruqlari; "TZ dan farqlar" bo'limi (PRD 7.1)
- [ ] SUBMISSION.md ro'yxati; dizayn havolasi (`docs/design/` skrinshotlar); 1–2 daqiqalik demo video
- [x] Faza 6 uchun vaqt: `ai-log/PROGRESS.md`, `PORTFOLIO.md` (o'z so'zlaringiz bilan)

**Tayyor:**
- [ ] PRD 2-bo'limdagi barcha muvaffaqiyat mezonlari tekshirilgan
- [x] `docs_check.py` OK, repoda sir yo'q
- [x] VERSION = 1.0.0, CHANGELOG, `git tag -a v1.0.0`, push (23:59 Toshkent vaqtidan oldin)

---

## Kuponlar va aksiyalar analitikasi (dasturchi g'oyasi, 1.0.0 dan keyin)

Maqsad: xaridorga shaxsiy kupon, rahbariyatga aksiyaning haqiqiy natijasi. Asos: `docs/decisions.md`, 2026-12-27.

**1.5.0 — Raqamli kuponlar**
- [x] Kupon qoidalari, poyga testlari
- [x] Admin: aksiyada kupon, kuponlar sahifasi, kassirlar
- [x] Kassir paneli: kamera, tasdiqlash, qaytarish, tarix
- [x] Xaridor: "Kupon olish", "Kuponlarim", bot
- [x] Rollback sinovi (1.4.0 kuponli bazada) va mustaqil xavfsizlik tekshiruvi
- [x] Haqiqiy telefonda Telegram ichida kupon (2026-12-27, dasturchi, test bot)
- [x] Telefon kassir kamerasi sifatida, jonli saytda (2026-12-27, dasturchi; telefon modeli yozilmagan)
- [ ] Xuddi shu sinov boshqa turdagi telefonda (Android va iPhone, ikkalasi ham)
- [x] VERSION, CHANGELOG, README, reliz (2026-12-27, 1.6.0 bo'lib)

Tayyor bo'lish mezoni: bitta kupon ikki kassada bir vaqtda faqat bir marta ishlaydi; eski versiyaga qaytib, yana yangisiga o'tilganda kupon yo'qolmaydi.

**1.6.0 — Aksiyalar analitikasi**
- [x] Admin sahifasi: ko'rish, berilgan, ishlatilgan, foiz, dinamika, voronka; do'kon, kategoriya, kanal va sana filtrlari
- [x] Botda ko'rilgan va ochilgan aksiyalarni sanash
- [x] "Siz uchun", Journey va xaritada kupon belgisi, kuponda "Yo'lga qo'shish"
- [x] Mustaqil tekshiruv, topilganlari tuzatildi
- [x] VERSION, CHANGELOG, README, reliz (2026-12-27, 1.6.0 bo'lib)

Tayyor bo'lish mezoni: 1 200 ta berilib, 340 tasi ishlatilsa sahifada 28,3% chiqadi; qaytarilgan amal sonni kamaytiradi; `COUPONS` bo'sh bo'lsa saytda belgi yo'q.

### 1.7.0: QR navigatsiya va «Men shu yerdaman» (F20)
- [x] 8 nuqta, `/q/<id>`, skaner, yo'lni qayta hisoblash, admin'da chop etish
- [x] Xaritada bitta tugma: joyni bosish yoki QR skanerlash
- [x] Mustaqil tekshiruvlar, topilganlari tuzatildi
- [x] Haqiqiy telefonda skanerlash (2026-12-27, dasturchi, tunnel orqali)
- [x] Telegram ichidagi skaner: test boti va jonli bot (2026-12-27, dasturchi, bitta telefon)
- [ ] Ikkinchi turdagi telefon (iPhone yoki Android)
- [x] VERSION, CHANGELOG, README, reliz (2026-12-27, `QR_NAV` o'chiq holda)

Tayyor bo'lish mezoni: kod skanerlangach yo'l o'sha joydan chiziladi, begona kod rad etiladi; `QR_NAV` bo'sh bo'lsa saytda tugma yo'q.

**1.8.0** — saytda Telegram bilan kirish, eslatma, chek summasi (so'ralsa).

## Kechikilsa nima qilinadi (oldindan kelishilgan)

**Qisqartirilishi mumkin** (har biri `decisions.md` ga yoziladi va PRD qabul mezoni ochiq o'zgartiriladi):
1. Bezaklar va animatsiyalar (har stage).
2. Jonli qidiruv → oddiy qidiruv formasi (filtrlar va natija tartibi saqlanadi).
3. Xarita chiroyi → oddiy to'rtburchak zonalar.
4. Rasm yuklash → tayyor demo rasmlardan tanlash (begona URL kiritish emas).

**Qisqartirilmaydi:** login va CSRF, audit log, ikki til, qidiruv normallashtirish, 24/24 xarita, bot kategoriyalari,
Mini App panel ranglari va "Orqaga" tugmasi, testlar.

P1 (analitika, ijarachi kabineti, moderatsiya, rollar) bu muddatda boshlanmaydi.
