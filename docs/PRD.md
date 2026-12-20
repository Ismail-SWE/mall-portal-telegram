# PRD — Product Requirements Document

> Faza 1 da birinchi versiya (nima va nega), Faza 3 da batafsil versiya.
> Stakeholder hal qilishi kerak bo'lgan savollar → `OPEN_QUESTIONS.md`. Taxminlar **ASSUMPTION** deb belgilanadi.

- **Loyiha:** Mohir Mall — savdo markazi uchun veb-portal, admin panel, Telegram bot va Mini App
- **Versiya:** 0.1 · **Sana:** 2026-12-20 · **Holat:** draft
- **Manbalar:** `projects/mall-portal/inputs/` (3 ta ovozli xabar + TZ), `docs/brainstorm/01–03`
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
- Do'kon tanlanganda xaritada **to'g'ri qavat** ochiladi va **to'g'ri do'kon** belgilanadi (12/12 do'kon uchun tekshiriladi).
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
Buyurtmachi tasdiqlamagan, o'zimiz taxmin qilgan joylar **ASSUMPTION** deb belgilangan (A1–A10, 10-bo'lim); belgi yo'q joylar buyurtmachi materiallari (ovozli xabar, TZ) yoki dasturchining aniq qaroridan olingan.

| ID | Talab | Muhimlik |
|---|---|---|
| F1 | Bosh sahifa: banner/rasm, savdo markazi haqida qisqa ma'lumot, manzil, ish vaqti, aloqa, qidiruv, faol aksiyalar | Must |
| F2 | Do'konlar katalogi: ro'yxat, nom / kategoriya / qavat / kalit so'z bo'yicha filtr va qidiruv | Must |
| F3 | **Qidiruvni normallashtirish (search normalisation):** qidiruv matni va saqlangan nomlar yagona shaklga keltiriladi, shuning uchun o'zbek lotin (do'kon, dokon), kirill (дўкон) va turk-uslubidagi belgilar (ş, ç, ğ, ö, õ: şarf, sharf) bir xil natija beradi; harf registri, apostrof turlari (' ʻ ‘ ` ’) va diakritikalar hisobga olinmaydi. **Tartib:** aynan mos keladigan natijalar birinchi, normallashtirish orqali topilganlar keyin chiqadi (ortiqcha natijalar xalaqit bermasligi uchun). Rus tilidagi qidiruv ham ishlaydi. Qoidalar jadvali: `brainstorm/04` | Must |
| F4 | Interaktiv xarita: 2 qavat (**ASSUMPTION A1**), qavat tanlash, kattalashtirish, do'kon zonasini bosish, tanlangan do'konni rang/nuqta bilan belgilash | Must |
| F5 | Katalogdan yoki qidiruvdan do'kon tanlanganda xaritada uning qavati avtomatik ochiladi | Must |
| F6 | Do'kon kartochkasi: nom, rasm, tavsif (nima sotadi), kategoriya, qavat, xaritadagi joyi, ish vaqti, telefon, Telegram havolasi | Must |
| F7 | Aksiyalar bo'limi: ikki tur — savdo markazi aksiyasi (do'konga bog'lanmagan) va do'kon aksiyasi; sarlavha, shart, rasm, boshlanish va tugash sanasi | Must |
| F8 | Hali boshlanmagan va muddati o'tgan aksiyalar faol aksiyalar orasida ko'rinmaydi (sayt, bot, Mini App); faqat boshlanish va tugash oralig'idagi aksiya ko'rinadi | Must |
| F9 | Telegram bot (xaridorlar uchun; **ASSUMPTION A3**): til tanlash, do'kon qidirish, kategoriyalar, aksiyalar, savdo markazi haqida, manzil/ish vaqti, aloqa; natijada do'kon kartochkasi va "Xaritada ko'rish" tugmasi | Must |
| F10 | Telegram Mini App (MVP da; **ASSUMPTION A7**, TZ da 2-bosqich): portalning asosiy imkoniyatlari (katalog, xarita, kartochka, aksiyalar) Telegram ichida | Must |
| F11 | Admin panel: xavfsiz kirish; do'konlar, kategoriyalar, qavatlar (va do'konning xaritadagi zonasi), aksiyalar uchun qo'shish / tahrirlash / faolsizlantirish / o'chirish; savdo markazining manzili, ish vaqti va aloqa ma'lumotlarini tahrirlash | Must |
| F12 | Sayt, bot va Mini App bitta ma'lumot manbaidan foydalanadi: admin o'zgarishi hamma joyda ko'rinadi | Must |
| F13 | Ikki interfeys tili: o'zbek (lotin) va rus, tilni almashtirish | Must |
| F24 | Qisqacha foydalanish yo'riqnomasi: admin uchun (kirish, do'kon va aksiya qo'shish, audit log) va xaridor uchun (sayt, bot, Mini App); `README.md` ichida yoki `docs/` da qisqa hujjat (kengaytirilgan qo'llanma va trening doiradan tashqari) | Must |
| F14 | Oddiy analitika: qidiruvlar, kartochka ko'rishlar, telefon/Telegram bosishlar; kun/hafta/oy kesimi | Should |
| F15 | Ijarachi kabineti: faqat o'z do'koni ma'lumoti va aksiyalarini o'zgartirish (bot yoki veb orqali) | Should |
| F16 | Moderatsiya: ijarachi o'zgarishi admin tasdiqlagandan keyin chiqadi; rad etish | Should |
| F17 | Oddiy audit log: admin kimligi, qanday o'zgarish qilgani (qaysi yozuv, qo'shish/tahrir/o'chirish) va vaqti saqlanadi; admin panelda **alohida bo'lim** ("Audit log") sifatida ro'yxat ko'rinadi. Murakkab imkoniyatlar (eski/yangi qiymat taqqoslash, filtr, eksport, o'zgarishni qaytarish) keyingi versiyada. TZ da bu admin panelning qabul mezoni | Must |
| F18 | Qo'shimcha rollar: moderator, ijarachi, analitik | Should |
| F19 | CSV/Excel import | Could |
| F20 | QR kod orqali "Siz shu yerdasiz" navigatsiyasi | Could |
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
  repoga tushmaydi; Mini App foydalanuvchi ma'lumoti server tomonda tekshiriladi.
- **Shaxsiy ma'lumot:** xaridor ro'yxatdan o'tmaydi; MVP da xaridorning telefon raqami yoki Telegram ID si
  saqlanmaydi (**ASSUMPTION**).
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
- Murakkab audit funksiyalari (qiymatlarni taqqoslash, filtr, eksport, qaytarish).
- P1 bandlari (F14–F16, F18) vaqt qolsa qilinadi, qilinmasa bu yerda qoladi.

## 8. Ekranlar / sahifalar ro'yxati

**Veb-portal va Mini App (xaridor):**
1. Bosh sahifa — banner, qisqa ma'lumot, qidiruv maydoni, kategoriyalar, faol aksiyalar, manzil / ish vaqti / aloqa.
2. Do'konlar katalogi — qidiruv, kategoriya va qavat filtrlari, do'kon kartalari ro'yxati.
3. Xarita — qavat tanlagich, SVG reja, kattalashtirish, belgilangan do'kon, zona bosilganda qisqa ma'lumot.
4. Do'kon sahifasi — rasm, tavsif, kategoriya, qavat, ish vaqti, telefon, Telegram, "Xaritada ko'rish".
5. Aksiyalar — savdo markazi va do'kon aksiyalari, muddati bilan.
6. Biz haqimizda / aloqa — manzil, ish vaqti, xarita havolasi, telefon.

**Telegram bot:** menyu — "Do'kon topish", "Qavatlar xaritasi", "Aksiyalar", "Biz haqimizda", "Manzil va ish vaqti", "Bog'lanish", "Til".

**Admin panel:** kirish; boshqaruv paneli; do'konlar (ro'yxat + forma); kategoriyalar; qavatlar va xarita zonalari; aksiyalar (ikki tur); savdo markazi ma'lumotlari (manzil, ish vaqti, aloqa); audit log (alohida bo'lim).

## 9. Texnik yo'nalish (Faza 3 da to'ldiriladi)

Stack tanlangan (2026-12-20, `decisions.md`): Express 5 + TypeScript + Handlebars (server render) + MongoDB Atlas (Mongoose) + JWT (`httpOnly` cookie) + grammY webhook, Vercel'da. Asoslash va muqobillar: `docs/RESEARCH.md` (Executive Summary, 5-bo'lim). Research savollari:
- Bitta adaptiv veb-portalni Telegram Mini App sifatida ham ishlatish mumkinmi?
- Sayt, bot va Mini App uchun umumiy backend va bitta baza.
- SVG qavat xaritasi: zona ↔ do'kon bog'lanishi, mobil'da zoom.
- Qidiruvni normallashtirish: o'zbek lotin/kirill/turk-uslubidagi harflar mosligi, apostrof turlari, qidiruv usullari (bazada va ilovada), 12 do'kon uchun yetarlimi.
- Bepul yoki arzon HTTPS hosting.

Batafsil: `ARCHITECTURE.md`, `decisions.md`.

## 10. Xavf va taxminlar

**ASSUMPTION lar:**
- A1. Demo savdo markazi "Mohir Mall": 2 qavat, 12 do'kon, 5 kategoriya (erkaklar, ayollar, bolalar kiyimi, oyoq kiyim, kosmetika); reja va kontent o'ylab topilgan.
- A2. Ovozli xabardagi "to'lov moslashgan" = "to'liq moslashgan" (adaptiv); onlayn to'lov MVP da yo'q.
- A3. MVP bot xaridorlar uchun; ijarachilar ma'lumotni admin orqali yangilaydi (ovozli xabar 2 dan ongli farq: vaqt sababli).
- A4. MVP da bitta Admin roli; tizim keyin rol qo'shishga tayyor bo'ladi.
- A5. Interfeys: o'zbek (lotin) + rus. Qidiruv: dasturchi "eski/yangi alifbo" deganda faqat kirill/lotinni emas, turk-uslubidagi yozuvni ham nazarda tutgan (ş, ç, ğ, ö, õ). Harf moslashuvi dasturchi tomonidan **tasdiqlandi**: ş=sh, ç=ch, ğ=g', ö=õ=o'; apostrofli va apostrofsiz yozuv ikkalasi ham topiladi. Aynan mos natijalar birinchi, normallashtirish orqali topilganlar keyin chiqadi. **Research (2026-12-20):** ş, ç, ğ, ö 2026-yil 21-oktabrda imzolangan qonun bo'yicha rasmiy alifbo harflari, 2027-yil 22-aprelda kuchga kiradi (`RESEARCH.md` 0-bo'lim); amalga oshirish taklifi `RESEARCH.md` 2.3.
- A6. Xaridor ro'yxatdan o'tmaydi, shaxsiy ma'lumot saqlanmaydi.
- A7. Mini App MVP da (TZ da 2-bosqich), chunki Telegram O'zbekistonda asosiy kanal (TZ 10-bo'lim).
- A8. Savdo markazi manzili, ish vaqti, aloqa ma'lumotlari, tavsiflar va rasmlar demo (o'ylab topilgan); haqiqiy qiymatlarni admin kiritadi.
- A9. Audit log MVP da oddiy: kim, nima, qachon (dasturchi qarori; buyurtmachi tafsilotni aytmagan).
- A10. Muvaffaqiyat mezonlari (2-bo'lim) va 12/12 do'kon tekshiruvi bizning o'z mezonlarimiz.

**Xavflar:**
- **Hajm:** P0 da uchta mahsulot (portal, admin, bot + Mini App) 7 kunda. Choralar: Planning'da P0 ichida tartib, avval portal va xarita.
- **Qidiruv:** normallashtirish qoidalari noto'g'ri bo'lsa, xaridor do'konni topa olmaydi yoki ortiqcha natija chiqadi; 12 ta do'kon uchun test ro'yxati (do'kon, dokon, дўкон, şarf/sharf...) yoziladi.
- **Xarita:** demo SVG rejani chizish va zonalarni do'konga bog'lash kutilganidan ko'p vaqt olishi mumkin.
- **Telegram:** bot va Mini App HTTPS va haqiqiy telefonda sinovni talab qiladi; deploy erta bo'lishi kerak.
- **TZ dan farq:** analitika, rollar, moderatsiya MVP da yo'q (audit log oddiy shaklda MVP da); buyurtmachi uchun sabablari `decisions.md` da.
- **Buyurtmachi javobsiz savollari:** `OPEN_QUESTIONS.md` #1–#10.
