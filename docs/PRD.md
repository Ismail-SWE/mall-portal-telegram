# PRD — Product Requirements Document

> Faza 1 da birinchi versiya (nima va nega), Faza 3 da batafsil versiya.
> Stakeholder hal qilishi kerak bo'lgan savollar → `OPEN_QUESTIONS.md`. Taxminlar **ASSUMPTION** deb belgilanadi.

- **Loyiha:** Mohir Mall — savdo markazi uchun veb-portal, admin panel, Telegram bot va Mini App
- **Versiya:** 0.3 (Planning, mustaqil audit bo'yicha yangilangan) · **Sana:** 2026-12-20 · **Holat:** dasturchi tasdiqlagan (2026-12-20)
- **Manbalar:** `projects/mall-portal/inputs/` (3 ta ovozli xabar + TZ), `docs/brainstorm/01–04`, `docs/RESEARCH.md`
- **Texnik hujjatlar:** `docs/ARCHITECTURE.md` (qanday quriladi), `docs/STAGES.md` (qachon va qaysi tartibda)
- **Muddat:** 2026-12-27, 23:59 (Toshkent vaqti), 7 kun, bitta dasturchi

## 1. Muammo

Toshkentdagi yirik savdo markaziga kelgan (yoki kelmoqchi bo'lgan) odam kerakli do'konni tez topa olmaydi:
qaysi do'kon nima sotadi, qaysi qavatda, qayerda joylashgan, hozir qanday aksiya bor, do'kon bilan qanday
bog'lanish mumkin. Hozir bu ma'lumot qayerda va qanday saqlanishi buyurtmachi aytmagan (**ASSUMPTION:** tarqoq: ijtimoiy tarmoqlar, Telegram kanallar, joyidagi stendlar).
Savdo markazi esa o'zining zamonaviy, premium darajasini onlayn ko'rsata olmayapti, ijarachilarning
ma'lumotlarini bir joyda boshqarish va xaridorlar qiziqishini o'lchash imkoni yo'q.

## 2. Maqsad va muvaffaqiyat mezonlari

**Maqsad:** savdo markazining raqamli vitrinasi va navigatsiyasi: xaridor kerakli do'konni **2–3 bosishda**
topadi va u bilan bog'lanadi; ma'muriyat kontentni bir joydan boshqaradi; xuddi shu ma'lumot sayt, Telegram
bot va Mini App'da bir xil ko'rinadi.

**Muvaffaqiyat mezonlari (MVP demo uchun; bu mezonlar buyurtmachi tasdiqlamagan, ASSUMPTION; "2–3 bosish" va 360 px TZ dan olingan):**
- Bosh sahifadan istalgan do'kon kartochkasiga **≤3 bosish**.
- Do'kon tanlanganda xaritada **to'g'ri qavat** ochiladi va **to'g'ri do'kon** belgilanadi (24/24 do'kon uchun tekshiriladi).
- Qidiruv yozuvdan qat'i nazar do'konni topadi: "do'kon", "dokon", "дўкон", "sharf", "şarf"; aynan mos natija ro'yxatda birinchi turadi.
- Admin har bir o'zgarishi (kim, nima, qachon) audit logda ko'rinadi.
- Telegram bot va Mini App **Telegramning o'zida, haqiqiy telefonda** tekshirilgan va ishlaydi (kompyuterda ochilgani yetarli emas).
- Qidiruvdagi harf moslashuvi va natijalar tartibi (aynan mos birinchi) testlar bilan tekshiriladi.
- Muddati o'tgan aksiya ro'yxatda ko'rinmaydi.
- Admin panelda kiritilgan o'zgarish sayt, bot va Mini App'da qayta kiritishsiz ko'rinadi.
- 360 px kenglikdagi telefonda barcha asosiy sahifalar qulay ishlaydi.

**Keyinchalik o'lchanadigan KPI (TZ 10-bo'lim, P1 analitika):** qidiruv → kartochka ochish, kartochka → aloqa bosish,
aksiya ko'rishlar. Sayt ko'rishlari savdo markaziga **real tashrif** deb hisoblanmaydi.

## 3. Foydalanuvchilar (personas)

| Rol | Kim | Asosiy ehtiyoj | MVP da |
|---|---|---|---|
| Xaridor | Savdo markaziga kelgan yoki kelmoqchi bo'lgan odam, ko'pincha telefondan | Kerakli do'konni tez topish, qavatda qayerdaligini ko'rish, aksiyalarni bilish, do'kon bilan bog'lanish | Ha (asosiy foydalanuvchi) |
| Admin (ma'muriyat / marketing) | Savdo markazi xodimi | Do'konlar, kategoriyalar, qavatlar va aksiyalarni bir joyda boshqarish | Ha (bitta rol) |
| Ijarachi (do'kon egasi) | Do'kon egasi yoki menejeri | O'z do'koni ma'lumoti, aksiyasi, mahsulot va narxlarini o'zi yangilash | Yo'q, P1 (**ASSUMPTION:** MVP da ma'lumotni admin kiritadi) |
| Analitik / rahbariyat | Marketing va direktor | Qidiruv va qiziqish statistikasi | Yo'q, P1 |

## 4. Asosiy foydalanish ssenariylari (user stories)

- Men **xaridor** sifatida "oyoq kiyim" kategoriyasini tanlab, shu yo'nalishdagi do'konlar ro'yxatini ko'rmoqchiman, chunki aniq do'kon nomini bilmayman.
- Men **xaridor** sifatida do'kon nomini (kirill yoki lotinda) yozib topmoqchiman, chunki qaysi yozuvda yozishim farq qilmasligi kerak.
- Men **xaridor** sifatida do'konni tanlaganimda xaritada uning qavati avtomatik ochilib, joyi belgilanishini istayman, chunki savdo markazida adashmasligim kerak.
- Men **xaridor** sifatida qavatlarni qo'lda almashtirib, xaritani kattalashtirib ko'rmoqchiman, chunki atrofdagi do'konlarni ham ko'rmoqchiman.
- Men **xaridor** sifatida do'kon kartochkasidan bir bosishda qo'ng'iroq qilmoqchi yoki Telegram'ga o'tmoqchiman, chunki mahsulot borligini oldindan bilmoqchiman.
- Men **xaridor** sifatida hozir amaldagi aksiyalarni (savdo markazining umumiy va do'konlarnikini) ko'rmoqchiman, chunki chegirmadan foydalanmoqchiman.
- Men **xaridor** sifatida Telegram'dan chiqmasdan do'kon, aksiya, manzil va ish vaqtini topmoqchiman, chunki Telegram'dan ko'p foydalanaman.
- Men **xaridor** sifatida sayt va botni o'zbek yoki rus tilida ishlatmoqchiman.
- Men **admin** sifatida xavfsiz kirib, do'kon qo'shmoqchi, tahrirlamoqchi, faolsizlantirmoqchi yoki o'chirmoqchiman, chunki ijarachilar almashib turadi.
- Men **admin** sifatida savdo markazi aksiyasini (masalan, Black Friday) va do'kon aksiyasini muddati bilan qo'shmoqchiman, chunki muddat tugaganda ular o'zi yopilishi kerak.
- Men **admin** sifatida kategoriyalar, qavatlar va do'konning xaritadagi joyini boshqarmoqchiman.

## 5. Funksional talablar

Muhimlik: **Must** = P0 (MVP), **Should** = P1 (vaqt yetsa), **Could** = P2 (keyingi versiyalar).
Buyurtmachi tasdiqlamagan, o'zimiz taxmin qilgan joylar **ASSUMPTION** deb belgilangan (A1–A15, 10-bo'lim); belgi yo'q joylar buyurtmachi materiallari (ovozli xabar, TZ) yoki dasturchining aniq qaroridan olingan.

| ID | Talab | Muhimlik |
|---|---|---|
| F1 | Bosh sahifa: banner/rasm, savdo markazi haqida qisqa ma'lumot, manzil, ish vaqti, aloqa, qidiruv, faol aksiyalar | Must |
| F2 | Do'konlar katalogi: ro'yxat, nom / kategoriya / qavat / kalit so'z bo'yicha filtr va qidiruv. Kartada do'konning hozirgi aksiyasi ham ko'rinadi (dasturchi taklifi, 2026-12-23) | Must |
| F3 | **Qidiruvni normallashtirish (search normalisation):** qidiruv matni va saqlangan nomlar yagona shaklga keltiriladi, shuning uchun o'zbek lotin (do'kon, dokon), kirill (дўкон) va turk-uslubidagi belgilar (ş, ç, ğ, ö, õ: şarf, sharf) bir xil natija beradi; harf registri, apostrof turlari (' ʻ ‘ ` ’) va diakritikalar hisobga olinmaydi. **Tartib:** aynan mos keladigan natijalar birinchi, normallashtirish orqali topilganlar keyin chiqadi (ortiqcha natijalar xalaqit bermasligi uchun). Rus tilidagi qidiruv ham ishlaydi. Nomida bu so'z bor do'kon bo'lmasa, "do'kon" yoki "магазин" so'zi hamma do'konni ko'rsatadi (ASSUMPTION, 2026-12-26). Kategoriya nomi ham topiladi ("kiyim", "обувь"), lekin do'kon nomi va kalit so'zdan keyin (dasturchi tasdiqladi, 2026-12-23). Qoidalar jadvali: `brainstorm/04`. **Smart Search 2.0** (dasturchi g'oyasi, buyurtmachi talabi emas; 1.8.0 ga rejalangan): hech narsa topilmasa imlo xatosi, sinonim va qo'shimcha hisobga olinadi; ishonch past bo'lsa faqat so'raladi (ASSUMPTION: chegaralar va sinonimlar ro'yxatini biz tanladik) | Must |
| F4 | Interaktiv xarita: 2 qavat (**ASSUMPTION A1**), qavat tanlash, kattalashtirish, do'kon zonasini bosish, tanlangan do'konni rang/nuqta bilan belgilash | Must |
| F5 | Katalog va qidiruvda do'kon nomi kartochkaga olib boradi; yonidagi "Xaritada" tugmasi (va kartochkadagi "Xaritada ko'rish") xaritani **bitta bosishda** ochadi: uning qavati avtomatik tanlanadi va zona belgilanadi. `store` va `floor` zid bo'lsa do'konning haqiqiy qavati ustun; noma'lum yoki faolsiz do'konda hech qaysi zona belgilanmaydi | Must |
| F6 | Do'kon kartochkasi: nom, rasm, tavsif (nima sotadi), kategoriya, qavat, xaritadagi joyi, ish vaqti, telefon, Telegram havolasi | Must |
| F7 | Aksiyalar bo'limi: ikki tur — savdo markazi aksiyasi (do'konga bog'lanmagan) va do'kon aksiyasi; sarlavha, shart, rasm, boshlanish va tugash sanasi; ixtiyoriy chegirma foizi va qolgan kunlar soni (dasturchi tasdiqladi, 2026-12-23) | Must |
| F8 | Hali boshlanmagan, muddati o'tgan, qo'lda o'chirilgan aksiyalar va yopiq do'kon aksiyalari faol ro'yxatda ko'rinmaydi (sayt, bot, Mini App). Aksiya tugash kunining oxirigacha (Toshkent vaqti bilan keyingi kun 00:00 gacha) ko'rinadi | Must |
| F9 | Telegram bot (xaridorlar uchun; **ASSUMPTION A3**): til tanlash, do'kon qidirish, kategoriyalar, aksiyalar, savdo markazi haqida, manzil/ish vaqti, aloqa; natijada do'kon kartochkasi va "Xaritada ko'rish" tugmasi | Must |
| F10 | Telegram Mini App (MVP da; **ASSUMPTION A7**, TZ da 2-bosqich): portalning asosiy imkoniyatlari (katalog, xarita, kartochka, aksiyalar) Telegram ichida | Must |
| F11 | Admin panel: xavfsiz kirish; do'konlar, kategoriyalar va aksiyalar uchun qo'shish / tahrirlash / faolsizlantirish / o'chirish; do'konni xaritadagi **bo'sh zonaga** biriktirish; qavatlar uchun nom va zona yorliqlarini tahrirlash; savdo markazining manzili, ish vaqti va aloqa ma'lumotlarini tahrirlash. **Torayish (OPEN_QUESTIONS #18, dasturchi tasdiqladi):** qavat rejasi (SVG) chizma ishi bo'lgani uchun yangi qavat qo'shish yoki qavatni o'chirish adminga berilmaydi; qavatlar ro'yxati repodan keladi. Faol do'koni bor kategoriya o'chirilmaydi va faolsizlantirilmaydi (avval do'konlar boshqa kategoriyaga ko'chiriladi); aksiyasi bor do'kon o'chirilmaydi | Must |
| F12 | Sayt, bot va Mini App bitta ma'lumot manbaidan foydalanadi: admin o'zgarishi hamma joyda ko'rinadi | Must |
| F13 | Xaridor interfeysi (sayt, Mini App, bot) ikki tilda: o'zbek (lotin) va rus; til almashtirilganda shu sahifa, qavat va filtrlar saqlanadi, bot tilni eslaydi. Admin panel interfeysi faqat o'zbek tilida, kontent esa ikki tilda kiritiladi (**ASSUMPTION A13**) | Must |
| F24 | Qisqacha foydalanish yo'riqnomasi: admin uchun (kirish, do'kon va aksiya qo'shish, audit log) va xaridor uchun (sayt, bot, Mini App); `README.md` ichida yoki `docs/` da qisqa hujjat (kengaytirilgan qo'llanma va trening doiradan tashqari) | Must |
| F14 | Oddiy analitika: qidiruvlar, kartochka ko'rishlar, telefon/Telegram bosishlar; kun/hafta/oy kesimi | Should |
| F15 | Ijarachi kabineti: faqat o'z do'koni ma'lumoti va aksiyalarini o'zgartirish (bot yoki veb orqali) | Should |
| F16 | Moderatsiya: ijarachi o'zgarishi admin tasdiqlagandan keyin chiqadi; rad etish | Should |
| F17 | Oddiy audit log: admin kimligi, qanday o'zgarish qilgani (qaysi yozuv, qo'shish/tahrir/o'chirish/faolsizlantirish, kirish/chiqish) va vaqti saqlanadi; admin panelda **alohida bo'lim** ("Audit log"). **Audit yozuvi va o'zgarish bitta tranzaksiyada**: audit yozilmasa o'zgarish ham saqlanmaydi. Murakkab imkoniyatlar (eski/yangi qiymat taqqoslash, filtr, eksport, qaytarish) keyingi versiyada. TZ da bu admin panelning qabul mezoni | Must |
| F18 | Qo'shimcha rollar: moderator, ijarachi, analitik | Should |
| F19 | CSV/Excel import | Could |
| F20 | QR kod orqali "Siz shu yerdasiz" navigatsiyasi: 8 nuqta, qayta skanerlashda yo'l yangilanadi, admin belgilarni chop etadi (1.7.0, `QR_NAV` bilan yoqiladi). ASSUMPTION: nuqtalar joyi demo xaritaga qarab tanlangan | Could |
| F25 | Shopping Journey: 8 tagacha do'konga bitta eng qisqa yo'l, raqamlar, "Bordim", qayta hisoblash; botda tanlash (dasturchi g'oyasi, buyurtmachi talabi emas; 0.6.0) | Could |
| F26 | Smart Onboarding va "Siz uchun": ikki savol, shularga mos 4 ta do'kon, aksiya va tayyor yo'l; javob brauzerda turadi, registratsiya yo'q (dasturchi g'oyasi, buyurtmachi talabi emas; 1.2.0) | Could |
| F27 | Raqamli kuponlar: aksiyaga admin yoqadi; har kishiga bitta, faqat Telegram orqali; QR har 30 soniyada yangilanadi; kassir skanerlaydi, shartini ko'radi va tasdiqlaydi (skanerning o'zi ishlatmaydi); kassir faqat o'z do'koni; xatoni qaytarish; "Kuponlarim" (dasturchi g'oyasi, buyurtmachi talabi emas; 1.5.0). 1.6.0: aksiyalar analitikasi va kupon belgilari ("Siz uchun", xarita, Journey) | Could |
| F21 | Mahsulotlar katalogi, narxlar | Could |
| F22 | Marketplace, onlayn buyurtma, to'lov (Click/Payme), yetkazib berish | Could |
| F23 | Loyalty dasturi, CRM/POS integratsiyalari, murakkab analitika | Could |

## 6. Nofunksional talablar

- **Mobil birinchi:** 360 px dan boshlab telefon, planshet, kompyuterda qulay; asosiy brauzerlar.
- **Dizayn:** zamonaviy, minimalistik, premium; ortiqcha rang va animatsiya yo'q; ko'zni chalg'itmaydi.
- **Tezlik:** sekin mobil internetda ham yengil sahifalar; rasmlar siqilgan va kerak bo'lganda yuklanadi.
  TZ maqsadi: mobil Lighthouse Performance ≥80 (demo'da o'lchab ko'riladi, kafolat emas).
- **Tillar:** interfeys o'zbek (lotin) + rus; qidiruv yozuvdan mustaqil (lotin, kirill, turk-uslubidagi belgilar) — F3.
- **Xavfsizlik:** HTTPS; admin uchun xavfsiz login; huquqlar server tomonda tekshiriladi; kiritilgan ma'lumot
  validatsiya qilinadi; login va ochiq endpointlarda rate limiting; bot tokeni, parollar va kalitlar faqat `.env` da,
  repoga tushmaydi; Mini App ochiq ma'lumotni ko'rsatadi va foydalanuvchi kimligidan foydalanmaydi (Telegram ismi yoki ID ga qarab huquq berilmaydi); keyinchalik kirish yoki shaxsiy amal qo'shilsa, avval serverda `initData` imzosi tekshiriladi.
- **Shaxsiy ma'lumot:** xaridor ro'yxatdan o'tmaydi; ismi, telefon raqami va xabar matni saqlanmaydi. Botda faqat Telegram chat ID, tanlangan til va oxirgi faollik vaqti saqlanadi (bot tilni eslashi uchun); 180 kun faol bo'lmasa avtomatik o'chadi, foydalanuvchi so'rasa (`/delete`) darhol o'chiriladi, bot bloklansa ham o'chiriladi (A12, `OPEN_QUESTIONS.md` #17, dasturchi tasdiqladi). Hosting va bot servislari o'z texnik loglarini yuritadi, biz ularga shaxsiy ma'lumot yozmaymiz.
  chat ID va tanlangan til saqlanadi, shunda bot tilni eslab qoladi (**ASSUMPTION A12**, `OPEN_QUESTIONS.md` #17).
- **Accessibility:** klaviatura bilan foydalanish va ekran o'quvchi uchun asosiy belgilar (alt matn, yorliqlar).
- **SEO:** sahifa sarlavhalari va meta teglar, do'kon sahifalari qidiruv tizimlarida topiladi.
- **Ishonchlilik:** 2FA, avtomatik backup, monitoring va 99,5% uptime MVP da **qilinmaydi**; buni hujjatlarda ochiq aytamiz.

## 7. Doiradan tashqari (Out of scope)

Bu versiyada (MVP, 0.x) **qilinmaydi**:
- Marketplace, onlayn buyurtma va to'lov, yetkazib berish, loyalty, CRM/POS.
- Mahsulotlar katalogi va narxlar (ovozli xabar 2 dagi g'oya; TZ da 2-bosqich).
- QR navigatsiya, tadbirlar taqvimi, savol-javob va fikr-mulohaza.
- CSV/Excel import, admin treningi va kengaytirilgan qo'llanma (qisqa yo'riqnoma F24 da bor).
- Xaridor ro'yxatdan o'tishi va shaxsiy kabineti.
- Haqiqiy savdo markazi ma'lumotlari: reja, do'konlar, rasm, logotip, dron video (demo kontent ishlatiladi).
- Ingliz tili.
- Yangi qavat yaratish va qavatni o'chirish (hozircha 2 ta tayyor qavat; keyingi versiyada, #18).
- Murakkab audit funksiyalari (qiymatlarni taqqoslash, filtr, eksport, qaytarish).
- P1 bandlari (F14–F16, F18) shu 7 kunlik reja doirasida boshlanmaydi (`STAGES.md` bilan bir xil); keyingi versiyada.

### 7.1 TZ dan farqlar (reliz hisobotiga ochiq yoziladi)

| TZ talabi | MVP da | Sabab | Real mijozga topshirishdan oldin |
|---|---|---|---|
| 4 ta rol (superadmin, kontent-menejer, ijarachi, analitik) | Bitta Admin roli | 7 kun; qaror `decisions.md` | Rollar va huquqlar qo'shiladi |
| Ijarachi kabineti va moderatsiya | Yo'q (P1) | Vaqt | Alohida bosqich |
| Analitika (qidiruv, ko'rishlar, bosishlar) | 1.3.0 dan bor, xarita 1.4.0 dan (aksiyalar bo'limi hali yo'q) | Vaqt | KPI shu bilan o'lchanadi |
| Mini App 2-bosqichda | MVP da, faqat ochiq ma'lumot | Telegram asosiy kanal (A7) | `initData` tekshiruvi shaxsiy amal bilan birga |
| Qavatlarni admin to'liq boshqaradi | Nom va zona yorliqlari; hozircha 2 ta tayyor qavat, yangi qavat yaratish keyingi versiyada (dasturchi tasdiqladi, #18) | SVG chizma ishi | Admin'da chizma yuklash yoki zona muharriri |
| 2FA, avtomatik backup, monitoring, 99,5% uptime | Yo'q | Bepul rejalar | Pullik tarif va monitoring |
| Shaxsiy ma'lumotlar siyosati | Minimal saqlash (A12) va qisqa matn `/help` da | Xaridor ro'yxatdan o'tmaydi | To'liq siyosat va huquqiy ko'rik |
| Test va jonli muhitni ajratish | Alohida bazalar (test, lokal, jonli), alohida dev bot; preview muhit yo'q | Kichik loyiha | Staging muhit |
| Sitemap va tuzilmali ma'lumot (SEO) | `sitemap.xml`, `robots.txt` bor; tuzilmali ma'lumot yo'q | Vaqt | Do'kon sahifalariga schema.org |
| Vercel Hobby | Faqat shaxsiy/notijorat foydalanish | Bepul demo | Pullik reja yoki boshqa hosting (OPEN_QUESTIONS #9) |

## 8. Ekranlar / sahifalar ro'yxati

**Veb-portal va Mini App (xaridor):**
1. Bosh sahifa — banner, qisqa ma'lumot, qidiruv maydoni, kategoriyalar, faol aksiyalar, manzil / ish vaqti / aloqa.
2. Do'konlar katalogi — qidiruv, kategoriya va qavat filtrlari, do'kon kartalari ro'yxati.
3. Xarita — qavat tanlagich, SVG reja, kattalashtirish, belgilangan do'kon, zona bosilganda qisqa ma'lumot.
4. Do'kon sahifasi — rasm, tavsif, kategoriya, qavat, ish vaqti, telefon, Telegram, "Xaritada ko'rish".
5. Aksiyalar — savdo markazi va do'kon aksiyalari, muddati bilan.
6. Biz haqimizda / aloqa — manzil, ish vaqti, xarita havolasi, telefon.

**Telegram bot:** menyu — "Do'kon topish" (matn bilan qidirish yoki kategoriya tanlash), "Qavatlar xaritasi", "Aksiyalar", "Biz haqimizda", "Manzil va ish vaqti", "Bog'lanish", "Til", "Ma'lumotimni o'chirish".

**Admin panel:** kirish; boshqaruv paneli; do'konlar (ro'yxat + forma); kategoriyalar; qavatlar va xarita zonalari; aksiyalar (ikki tur); savdo markazi ma'lumotlari (manzil, ish vaqti, aloqa); audit log (alohida bo'lim).

## 9. Texnik yo'nalish

Stack (2026-12-20, `decisions.md`): Express 5 + TypeScript + Handlebars (server render) + MongoDB Atlas (Mongoose) + JWT (`httpOnly` cookie)
+ grammY webhook, Vercel'da; rasmlar Vercel Blob'da. Asoslash va muqobillar: `RESEARCH.md` (Executive Summary, 5-bo'lim).

Planning'da hal qilinganlar (batafsil `ARCHITECTURE.md`):
- **Bitta ilova:** sayt, Mini App (o'sha sahifalar Telegram ichida), admin panel va bot webhook'i bitta Express ilovasida, bitta bazada (F12).
- **Umumiy logika** `services/` da: qidiruv (`normalize()` + `searchKey`), faol aksiya filtri, audit log. Sayt va bot bir xil funksiyani chaqiradi.
- **Tillar:** URL'da (`/uz/...`, `/ru/...`), kontent `{ uz, ru }` shaklida (F13, SEO).
- **Xarita:** qavat SVG si repoda, do'kon bazada `floorId` + `zoneId` bilan bog'lanadi (F4, F5).
- **Xavfsizlik:** Argon2id, JWT cookie, login rate limit, CSRF token, webhook `secret_token`, `zod` validatsiya.
- **Testlar:** Vitest + Supertest; to'liq testlar GitHub Actions'da ishlaydi. Vercel aynan shu commitning majburiy testlari muvaffaqiyatli tugaguncha yangi versiyani asosiy domenga avtomatik ulamaydi (Deployment Checks). Bu sozlama ishlamasa, avtomatik ulash o'chiriladi va testdan o'tgan versiya qo'lda chiqariladi. Jonli sinovdan keyin o'sha commitga teg qo'yiladi. Eski sayt test yiqilganda ishlashda davom etadi (Stage 1 da isbotlanadi).

## 9.1 P0 talablarining qabul mezonlari va bosqichlari

Har bir P0 talab qaysi stage'da qilinadi va qachon "tayyor" hisoblanadi (`STAGES.md`). Stage 6 da har qatorga dalil
(test nomi, skrinshot yoki qisqa video) biriktiriladi. Bajarilgan sinovlar: 9.2.

| ID | Qabul mezoni (qanday tekshiriladi) | Stage |
|---|---|---|
| F1 | 360 px da yon tomonga chiqmaydi. Banner, qisqa ma'lumot, qidiruv, kategoriyalar, faol aksiyalar, manzil, ish vaqti, aloqa bor | 2 |
| F2 | Kategoriya + qavat + kalit so'z birga tanlanadi; havolani qayta ochganda shu filtrlar va natijalar qoladi; mos kelmasa bo'sh holat va "filtrni tozalash" | 2 |
| F3 | `do'kon, doʻkon, do‘kon, dokon, дўкон, dökon, dõkon` va `sharf, şarf, шарф` bir guruhni topadi; `ç/ch`, `ğ/g'`, katta harf, NFC/NFD va ruscha nom ham; yozilganiga aynan mosi birinchi; takror yo'q; do'kon tahrirlangach qidiruv yangilanadi; filtr (`floor=2`) jonli va oddiy qidiruvda bir xil; natijalar tartibi: "Nur" so'rovida "Nur" do'koni "Nuron" dan oldin (to'liq nom → nom boshi → ichida bor → kalit so'z → kategoriya nomi; ARCHITECTURE 5.1) | 2 |
| F4 | 2 qavat; barmoq bilan surish va kattalashtirish telefonda; ± tugmalari; zona bosilsa do'kon nomi va kartochkaga havola; zonalar klaviaturadan tanlanadi va fokus ko'rinadi | 3 |
| F5 | 24 do'kon uchun **oldindan yozilgan** (`tests/fixtures/map-zones.ts`) qavat va zona juftligi bilan solishtiriladi; sahifada aynan bitta zona belgilanadi; noma'lum yoki faolsiz do'kon hech qaysi zonani belgilamaydi; "Xaritada" tugmasi bitta bosish | 3 |
| F6 | Bosh sahifadan ≤ 3 bosish; rasm, nom, tavsif, kategoriya, qavat, ish vaqti bor; telefon va Telegram bir bosishda ochiladi | 2 |
| F7 | Ikki tur aksiya: sarlavha, shart, rasm, sanalar; do'kon aksiyasida do'kon nomi ham | 2 |
| F8 | Boshlanmagan, tugagan, o'chirilgan aksiya va yopiq do'kon aksiyasi sayt, bot va Mini App'da yo'q; chegara testi (ARCHITECTURE 3.6): 27-dek 23:59:59.999 ko'rinadi, 28-dek 00:00 yashiriladi | 2, 5 |
| F9 | Haqiqiy telefonda shaxsiy chatda: til, kategoriya, qidiruv, aksiyalar, aloqa, manzil, ish vaqti, xarita; natija saytdagi bilan bir xil; `/delete` saqlangan tilni o'chiradi va bot standart tilga qaytadi; `botChats` da 180 kunlik TTL indeks bor | 5 |
| F10 | Telegram ichida menyudan va aniq do'kondan ochiladi; katalog, aksiya, kartochka, to'g'ri qavatdagi xarita, Telegram panellari sahifa rangida (qorong'i temada ham o'z dizaynimiz, qaror 2026-12-25) va "Orqaga" (tarix bor va yo'q holatda) ishlaydi | 5 |
| F11 | Har bir kelishilgan obyekt uchun qo'shish, tahrirlash, faolsizlantirish, qayta yoqish, o'chirish; qavatda faqat nom va zona yorlig'i tahrirlanadi; 25-do'kon bo'sh zonaga qo'shiladi; ikki bir vaqtdagi so'rovdan faqat bittasi zonani egallaydi; do'kon faolsizlantirilib, o'rniga boshqasi qo'yilsa, avvalgisini qayta yoqish yangi joy talab qiladi; faol do'koni bor kategoriya faolsizlantirilmaydi; loginsiz `/admin` ochilmaydi; CSRF siz 403; 5 xatodan keyingi urinish 429 | 4 |
| F12 | **Stage 4:** admin telefonni o'zgartiradi; bazada, auditda, saytda va Telegram ichida qayta ochilgan sahifada yangi raqam ko'rinadi. **Stage 5:** botga yangi so'rov yuborilganda sayt, bot javobi va Mini App bir xil yangi raqamni beradi (eski xabarlarni qayta yozish talab qilinmaydi) | 4, 5 |
| F13 | Sayt va Mini App til almashtirganda sahifa, qavat va filtrni saqlaydi; bot tilni keyingi xabarda eslaydi; admin interfeysi o'zbekcha (A13) | 2, 5 |
| F17 | Login va har muvaffaqiyatli o'zgarishga bitta yozuv (kim, nima, qaysi obyekt, qachon); audit yiqitilsa o'zgarish saqlanmaydi (test); ilova logni tahrirlamaydi va o'chirmaydi | 4 |
| F24 | `/uz/help` va `/ru/help` xaridorga tushunarli (Stage 5 da tayyor); admin yo'riqnomasi Stage 4 davomida yoziladi: kirish, do'kon, aksiya va audit; boshqa odam ko'rsatma bilan vazifani bajara oladi (Stage 6 da tekshiriladi) | 4, 5, 6 |

### 9.2 Yakuniy sinov dalillari (Stage 6, 2026-12-26)

Jonli sayt (0.5.0) haqiqiy brauzerda (Chromium, 360 px telefon rejimi) ochib tekshirildi: 18 ta sahifa (ikki til), skript xatosi yo'q, yon tomonga
chiqadigan sahifa yo'q. Avtomatik testlar `tests/` da. **Haqiqiy telefon** ustunidagi "kutilmoqda" yozuvi dasturchi hali aytib tasdiqlamagan joylar.

| ID | Avtomatik test (fayl) | Jonli tekshiruv | Haqiqiy telefon |
|---|---|---|---|
| F1 | `pages`: "home has the search form, categories, promotions and contacts" | 360 px, uz va ru | ishladi |
| F2 | `pages`: "combines text, category and floor", "empty state" | havoladagi filtr saqlanadi, bo'sh holat ochiladi | kutilmoqda |
| F3 | `search`, `normalize` | sharf, şarf, шарф → Gucci; найк → Nike; "do'kon" jonli saytda **hech narsa topmadi**, 0.5.1 da tuzatildi | kutilmoqda |
| F4 | `map`, `map.test.js`, `floorPlan` | zonani bosish, havola va fokus | xarita va ikki barmoq ishladi |
| F5 | `map`: "its floor opens and only its place is highlighted" | **24/24**: har do'kon sahifasidan bitta bosish, qavat va zona to'g'ri | "Do'kon topish" ishladi |
| F6 | `pages`: "shows its own hours, contacts and promotions" | 24/24 da rasm va telefon bor. Do'konlarda Telegram havolasi kiritilmagan (faqat telefon) | kutilmoqda |
| F7 | `pages`: "shows active promotions of both types with the store name" | 4 ta umumiy, 3 ta do'kon aksiyasi; eng yaqin tugash sanasi 12-yanvar | kutilmoqda |
| F8 | `promotions`: "visible until the last millisecond of the last Tashkent day"; `bot`: "only the promotions that are active now" | muddati o'tgan aksiya yo'q | shart emas |
| F9 | `bot` (25 ta test), `botOutage`, `webhook` | webhook begona so'rovga 401 | menyu, qidiruv, kartochka ishladi; til tugmasi va `/delete` kutilmoqda |
| F10 | `telegram.test.js` | Telegram o'rnini bosuvchi skript bilan, qorong'i rejimda: ranglar o'zimizniki, "Orqaga" xarita → katalog → bosh sahifa | ishladi; qorong'i Telegram kutilmoqda |
| F11 | `adminContent`, `adminLogin` | loginsiz hamma bo'lim login sahifasiga yuboradi, o'zgartirish so'rovi 401; begona sayt 403; 6-urinish 429 | shart emas |
| F12 | `adminEverywhere`; `bot`: "shows a changed phone at once" | Nike telefoni paneldan o'zgartirilib, sayt, xarita, bot va Mini App'da ko'rildi | ishladi |
| F13 | `pages`: "switches the language on the same page and keeps the filters"; `bot`: "remembers the chosen language" | `/uz/stores?q=nike&floor=2` → `/ru/...` filtrlari bilan | kutilmoqda |
| F17 | `adminContent`: "is not saved when its record cannot be saved", "history" | jonli panelda telefon o'zgarishi tarixda ko'rindi | shart emas |
| F24 | `shopper`: "explains the same things in both languages" | `/uz/help`, `/ru/help`, `docs/ADMIN_GUIDE.md` bor | boshqa odam sinashi kutilmoqda |
| F25 | `journeyPlan`, `journey`, `journey.test.js`, `bot` | 0.6.0: Gucci, Prada, LEGO, Nike tanlandi, ikki qavat, "Bordim" bilan oxirigacha; uz va ru, 360 px, skriptsiz ham; noto'g'ri manzil xato bermaydi | jonli botda ishladi (2026-12-26) |
| F26 | `forYou` (unit va integration) | 1.3.0: ikki savol 360 px da o'zi ochildi, javobdan keyin "Siz uchun" va tayyor yo'l chiqdi, qayta yuklaganda savol takrorlanmadi; uz va ru | kutilmoqda |

0.6.0 chiqqach (2026-12-26, 16:40) xarita 24/24, 18 ta sahifa va tezlik qayta tekshirildi: natija bir xil. Shopping Journey sahifasi: Performance 100, Accessibility 93 (1.0.0 da tuzatildi).

1.3.0 chiqqach (2026-12-26, 20:47) jonli saytda 18 ta sahifa, 24/24 do'kon, Shopping Journey (uz, ru) va Mini App qayta tekshirildi: xato yo'q. Bosh sahifa Lighthouse: 100/100/100/100.

**Tezlik** (mobil Lighthouse, jonli sayt, bittadan o'lchov, maqsad ≥ 80): bosh sahifa 100, katalog 99, xarita 100, do'kon 100, aksiyalar 100.
Accessibility 97–100, Best Practices va SEO 100. Batafsil: `docs/design/README.md`.

**Himoya:** bitta manzildan 60 ta qidiruvdan keyin 429, soxta `X-Forwarded-For` bilan aylanib o'tib bo'lmaydi; bitta emailga 5 ta xato paroldan keyin 429;
`.env`, `.git` va manba kodi saytdan ochilmaydi; `npm audit` 0 ta zaiflik; git tarixida parol yoki token yo'q.

## 10. Xavf va taxminlar

**ASSUMPTION lar:**
- A1. Demo savdo markazi "Mohir Mall": 2 qavat (har birida 14 zona, jami 28; 4 tasi bo'sh, yangi do'kon sinovi uchun), 24 do'kon (dasturchi tanladi, 2026-12-24) (nomlari namuna uchun olingan haqiqiy brendlar), 6 kategoriya (erkaklar, ayollar, bolalar kiyimi, oyoq kiyim, kosmetika, shirinliklar va kafe); reja va kontent o'ylab topilgan.
- A2. Ovozli xabardagi "to'lov moslashgan" = "to'liq moslashgan" (adaptiv); onlayn to'lov MVP da yo'q.
- A3. MVP bot xaridorlar uchun; ijarachilar ma'lumotni admin orqali yangilaydi (ovozli xabar 2 dan ongli farq: vaqt sababli).
- A4. MVP da bitta Admin roli; tizim keyin rol qo'shishga tayyor bo'ladi.
- A5. Interfeys: o'zbek (lotin) + rus. Qidiruv: dasturchi "eski/yangi alifbo" deganda faqat kirill/lotinni emas, turk-uslubidagi yozuvni ham nazarda tutgan (ş, ç, ğ, ö, õ). Harf moslashuvi dasturchi tomonidan **tasdiqlandi**: ş=sh, ç=ch, ğ=g', ö=õ=o'; apostrofli va apostrofsiz yozuv ikkalasi ham topiladi. Aynan mos natijalar birinchi, normallashtirish orqali topilganlar keyin chiqadi. **Research (2026-12-20):** ş, ç, ğ, ö 2026-yil 21-oktabrda imzolangan qonun bo'yicha rasmiy alifbo harflari, 2027-yil 22-aprelda kuchga kiradi (`RESEARCH.md` 2.1-bo'lim); amalga oshirish taklifi `RESEARCH.md` 2.3.
- A6. Xaridor ro'yxatdan o'tmaydi. Bot tili uchun saqlanadigan ma'lumotlar A12 da ko'rsatilgan. 1.5.0 dan kupon olgan odam uchun raqamsiz yashirin iz ham turadi (F27, `decisions.md` 2026-12-27).
- A7. Mini App MVP da (TZ da 2-bosqich), chunki Telegram O'zbekistonda asosiy kanal (TZ 10-bo'lim).
- A8. Savdo markazi manzili, ish vaqti, aloqa ma'lumotlari, tavsiflar va rasmlar demo (o'ylab topilgan); haqiqiy qiymatlarni admin kiritadi.
- A9. Audit log MVP da oddiy: kim, nima, qachon (dasturchi qarori; buyurtmachi tafsilotni aytmagan).
- A10. Muvaffaqiyat mezonlari (2-bo'lim) va 24/24 do'kon tekshiruvi bizning o'z mezonlarimiz.
- A11. Aksiya sanalari Toshkent kalendar kunlarida kiritiladi; aksiya tugash kuni oxirigacha, ya'ni keyingi kun 00:00 (Toshkent) gacha ko'rinadi (`endsAt` chegaraga kirmaydi) (Planning, `decisions.md`).
- A12. Bot tilni eslab qolishi uchun faqat Telegram chat ID, tanlangan til va oxirgi faollik vaqti saqlanadi (dasturchi tasdiqladi 2026-12-20); ism, telefon va xabarlar saqlanmaydi. 180 kun faol bo'lmasa avtomatik o'chadi; foydalanuvchi so'rasa ("Ma'lumotimni o'chirish", `/delete`) o'chiriladi; bloklansa o'chiriladi. Bu A6 ga aniqlik kiritadi (`OPEN_QUESTIONS.md` #17). Kupon yozuvlari alohida: Telegram raqami yozilmaydi, undan olingan iz kampaniyadan keyin 30 kun turadi va `/delete` dan keyin ham qoladi (1.5.0).
- A13. Admin panel interfeysi faqat o'zbek tilida; F13 xaridor interfeysi uchun (admin bitta, savdo markazi xodimi).
- A15. Admin rasmni o'zi yuklamaydi, tayyor rasmlardan tanlaydi (dasturchi qarori, 2026-12-25); yuklash keyingi versiyada.
- A14. Yuklama maqsadi: 1 demo admin va bir vaqtda ~10 sinovchi; pullik servis xarajati 0 (bu buyurtmachining trafik bashorati emas).
- A15. Demo aksiyalar (6 ta: 4 faol, 1 boshlanmagan, 1 tugagan) va savdo markazi ma'lumotlari (tavsif, "Namuna ko'chasi, 1", `+998900000000`, ish vaqti 10:00–22:00) o'ylab topilgan (A8 ning davomi); chegirma va shartlar hech qaysi haqiqiy do'konga tegishli emas.

**Xavflar:**
- **Hajm:** P0 da uchta mahsulot (portal, admin, bot + Mini App) 7 kunda. Choralar: `STAGES.md` dagi tartib (1-kun deploy va webhook, keyin portal va xarita) va kechikilsa soddalashtirish ro'yxati.
- **Qidiruv:** normallashtirish qoidalari noto'g'ri bo'lsa, xaridor do'konni topa olmaydi yoki ortiqcha natija chiqadi; 24 ta do'kon uchun test ro'yxati (do'kon, dokon, дўкон, şarf/sharf...) yoziladi.
- **Xarita:** demo SVG rejani chizish va zonalarni do'konga bog'lash kutilganidan ko'p vaqt olishi mumkin.
- **Telegram:** bot va Mini App HTTPS va haqiqiy telefonda sinovni talab qiladi; deploy erta bo'lishi kerak.
- **TZ dan farq:** rollar va moderatsiya yo'q, analitika 1.3.0 da qo'shildi (audit log oddiy shaklda MVP da); buyurtmachi uchun sabablari `decisions.md` da.
- **Buyurtmachi javobsiz savollari:** `OPEN_QUESTIONS.md` #1–#10.
