# 02 — Dasturchining brainstormi: foydalanuvchilar, MVP hajmi va 7 kunlik reja

**Sana:** 2026-12-20 · **Faza:** 1 (Brainstorm) · **Muallif:** Khusniddin (dasturchi), tahlil: AI
**Manba:** dasturchining yozma brainstormi (to'liq matni pastda, "Ilova" bo'limida).
**Bog'liq:** [01-inputs-tahlili.md](01-inputs-tahlili.md), [../OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)

## 1. Qisqa xulosa

Dasturchi buyurtmachi g'oyasini to'g'ri tushungan: savdo markazining premium raqamli vitrinasi, do'konni
2–3 bosishda topish va xaridorni do'kon bilan bog'lash. Asosiy qaror: **7 kunda kichik, lekin haqiqatan
ishlaydigan MVP** (TZ 12-bo'limidagi "pilot" g'oyasiga tayangan holda), funksiyalar P0 / P1 / P2 ga ajratilgan.
Muddat: **2026-12-27, 23:59 (Toshkent)**.

## 2. Birinchi aylanadagi 5 ta savolga javoblar

| # | Savol (01-suhbat) | Dasturchi javobi | Holat |
|---|---|---|---|
| 1 | Demo'da eng muhim narsalar | Hammasi P0 da: portal, katalog + qidiruv, 2 qavatli SVG xarita, kartochka, aksiyalar, bot, Mini App, admin panel (CRUD), 2 til. Analitika va ijarachi kabineti P1 | javob berildi |
| 2 | Asosiy foydalanuvchi | Uch rol: xaridor, do'kon egasi, ma'muriyat. Amalda xaridor birinchi o'rinda (telefon orqali) | javob berildi |
| 3 | Telegram bot kim uchun | **Xaridorlar uchun** (qidiruv, kategoriya, xarita, aksiya, manzil, kontakt). Ijarachi boti/kabineti P1 | javob berildi |
| 4 | Tillar | O'zbek va rus | qisman: o'zbek kirill qidiruvi aytilmagan |
| 5 | Demo savdo markazi | 2 qavat, 12 do'kon, 5 kategoriya (erkaklar, ayollar, bolalar kiyimi, oyoq kiyim, kosmetika), demo ma'lumot | qisman: savdo markazi nomi hali yo'q |

## 3. Qabul qilingan qarorlar (dasturchi)

- **MVP hajmi:** 2 qavat, 12 do'kon, 5 kategoriya, o'zbek + rus. TZ: 1 qavat va 10–15 do'konli pilot;
  2-qavat **qavat almashtirish** va "kerakli qavatni avtomatik ochish"ni ko'rsatish uchun qo'shildi.
- **Ustuvorliklar:** P0 / P1 / P2 (to'liq ro'yxat Ilovada). P2: import, QR, mahsulot katalogi, marketplace,
  buyurtma, to'lov, yetkazish, loyalty, CRM/POS, murakkab analitika.
- **Bitta ma'lumotlar manbai:** sayt, bot va Mini App bitta backend va bitta bazadan foydalanadi
  (TZ talabiga mos: "sayt bilan bir bazaga ulangan"). Texnologiya **tanlanmagan**, Research'da.
- **Research uchun savol:** bitta adaptiv veb-portalni Telegram Mini App sifatida ham ishlatish mumkinmi?
- **Demo kontent:** haqiqiy reja, logotip, rasmlar yo'q, shuning uchun demo ma'lumot; hammasi ASSUMPTION.
- **Xavfsizlik minimumi:** admin uchun xavfsiz login, huquqlarni backend'da tekshirish, validatsiya,
  sirlar `.env` da, HTTPS. 2FA, monitoring, avtomatik backup, 99,5% uptime 7 kunda ulgurmasligi mumkin:
  hujjatlarda ochiq yoziladi.

## 4. 01-tahlildagi qarama-qarshiliklar bilan solishtirish

| 01 dagi # | Mavzu | Dasturchi pozitsiyasi | Izoh |
|---|---|---|---|
| 1 | Marketplace | P2 | TZ bilan mos ("MVP da shart emas") |
| 2 | Mahsulot katalogi | P2 (to'liq katalog) | TZ 9-bo'limiga mos. Lekin ovozli xabar 2 dagi "do'kon narxlarni o'zi yangilaydi" g'oyasi MVP da yo'q: PRD da ASSUMPTION |
| 3 | Bot auditoriyasi | Xaridorlar uchun; ijarachi rejimi P1 | **Ovozli xabar 2 dan farq qiladi**: u yerda bot asosan do'konlar uchun edi. Ongli tanlov, sababi yozilishi kerak |
| 4 | Mini App bosqichi | **P0** | TZ 9-bo'limida 2-bosqich. Biz uni oldinga oldik: Telegram O'zbekistonda asosiy kanal (TZ 10-bo'lim ham "Telegram ustuvor" deydi) |
| 5 | "To'lov moslashgan" | To'lov P2; "telefon, planshet, kompyuterda qulay" deb talqin qilindi | 01 dagi ASSUMPTION tasdiqlandi |
| 6 | Tillar | O'zbek + rus | Ingliz yo'q. Kirill qidiruvi ochiq |
| 7 | Aksiyalar egasi | Do'kon aksiyalari | Savdo markazining umumiy aksiyasi aytilmagan: ochiq |
| 8 | Qavat/do'kon soni | 2 / 12 | Demo ASSUMPTION |
| 9 | Rasmlar, video | Demo | ASSUMPTION |
| 10 | Hajm va muddat | 7 kun, P0/P1/P2 | Quyida xavf sifatida |

## 5. TZ dan ataylab orqaga surilganlar (sababi: 7 kunlik muddat)

| TZ dagi talab | TZ dagi joyi | Biz | Xavf |
|---|---|---|---|
| Analitika (kun/hafta/oy) | MVP moduli | P1 | MVP modullaridan biri yo'q bo'lishi mumkin |
| Rollar: superadmin, kontent-menejer, ijarachi, analitik | 5-bo'lim | P0 da faqat admin (ASSUMPTION) | Rollar keyin qo'shilsa, baza sxemasini oldindan shunga tayyorlash kerak |
| Ijarachi kabineti + moderatsiya | 4–5-bo'lim | P1 | Ovozli xabar 2 ning asosiy g'oyasi |
| O'zgarishlar jurnali (audit log) | Admin panel qabul mezoni | P1 | TZ da admin panel **qabul mezoni** sifatida yozilgan |
| CSV/Excel import | 8-bo'lim | P2 | Demo uchun 12 do'kon qo'lda kiritiladi |
| 2FA, backup, monitoring, 99,5% | 7–8-bo'lim | Hujjatda ochiq yoziladi | — |

Bularning har biri `docs/decisions.md` ga yozildi (MVP hajmi qarori).

## 6. AI kuzatuvlari (xavflar va bo'shliqlar)

1. **P0 hali ham katta.** 13 ta P0 band, ular ichida uchta alohida "mahsulot" bor: veb-portal, admin panel,
   bot + Mini App. Taklif: P0 ichida ham tartib bo'lsin (masalan: portal → xarita → admin → bot → Mini App),
   shunda 5-kun kechiksa ham demo qilinadigan narsa qoladi. Buni Planning'da `STAGES.md` da hal qilamiz.
2. **1-kun juda zich.** Brainstorm yakuni + PRD + Research + Planning bitta kunda. Bu uch faza, har biri o'z
   hujjatiga ega. Mumkin, lekin Research'ni yuzaki qilib qo'ymaslik kerak (u ham baholanadi).
3. **Ijarachi oqimi** (ovozli xabar 2) MVP da yo'q. Bu buyurtmachining eng aniq aytgan g'oyalaridan biri,
   shuning uchun PRD da "nega keyinga qoldirildi" ochiq yozilishi kerak.
4. **Audit log** TZ da admin panelning qabul mezoni. Oddiy "kim, nimani, qachon o'zgartirdi" jadvali arzon
   bo'lishi mumkin: Planning'da P0 ga ko'chirishni ko'rib chiqamiz.
5. **Rate limiting** xavfsizlik ro'yxatida yo'q. Mentor qoidalari (AGENTS.md, 7-bo'lim) bo'yicha admin login
   va ochiq endpointlarda shart.
6. **Shaxsiy ma'lumotlar:** bot Telegram ID ni ko'radi. TZ: "faqat zarurat bo'lsa yig'iladi". MVP da xaridordan
   hech narsa saqlamaslik eng oddiy yo'l (ASSUMPTION).
7. **Analitika ta'rifi yaxshi:** "sayt ko'rishlari ≠ real tashriflar" degan fikr TZ bilan to'liq mos.

## 7. ASSUMPTION lar (PRD v0.1 ga o'tadi)

- A1. Demo savdo markazi: 2 qavat, 12 do'kon, 5 kategoriya; reja va kontent o'ylab topilgan.
- A2. "To'lov moslashgan" = adaptiv dizayn; onlayn to'lov MVP da yo'q.
- A3. MVP bot xaridorlar uchun; ijarachilar ma'lumotni admin orqali yangilaydi (ijarachi kabineti P1).
- A4. MVP da bitta admin roli; boshqa rollar P1.
- A5. Tillar: o'zbek (lotin) va rus.
- A6. Xaridor ro'yxatdan o'tmaydi va uning shaxsiy ma'lumoti saqlanmaydi.
- A7. Mini App MVP da (TZ da 2-bosqich) — Telegram ustuvorligi sababli.

## 8. Keyingi aylana uchun savollar (dasturchiga)

1. O'zbek kirill yozuvida qidiruv kerakmi ("кийим" yozsa ham topsin)?
2. Savdo markazining o'zi o'tkazadigan umumiy aksiyalar bo'ladimi yoki faqat do'kon aksiyalari?
3. Admin panelda bitta rol yetadimi yoki admin + moderator?
4. Demo savdo markazining nomi qanday bo'ladi?

---

## Ilova: dasturchining brainstormi (so'zma-so'z)

> Brainstorm — loyiha haqidagi fikrlarim va rejalarim
>
> Men buyurtmachining uchta ovozli xabarini va texnik topshirig‘ini o‘qib chiqdim. Hozir loyiha haqida ancha yaxshi tasavvurga egaman.
>
> Mening tushunishimcha, buyurtmachi savdo markazi uchun zamonaviy, minimalistik va premium darajadagi raqamli platforma yaratmoqchi. Bundan asosiy maqsad savdo markazining darajasini ko‘rsatish, xaridorlarga kerakli do‘konlarni tez topishda yordam berish va do‘kon egalari bilan xaridorlar o‘rtasida qulay aloqa yaratish.
>
> Bu loyihada uchta asosiy foydalanuvchi bor deb o‘ylayman. Bular xaridorlar, do‘kon egalari va savdo markazi ma’muriyati.
>
> **Xaridorlar uchun**
>
> Xaridor saytga kirganida savdo markazi haqida umumiy ma’lumot olishi, uning manzili, ish vaqti va aloqa ma’lumotlarini ko‘rishi kerak. Saytda savdo markazining chiroyli rasmlari, bannerlari va imkoniyat bo‘lsa, professional videolari ham bo‘lishini istayman.
>
> Xaridor o‘ziga kerakli do‘konni nomi, kategoriyasi, qavati yoki kalit so‘z orqali qidira olishi kerak. Masalan, unga oyoq kiyim kerak bo‘lsa, oyoq kiyim kategoriyasini tanlaydi va savdo markazida shu yo‘nalishda ishlaydigan do‘konlar ro‘yxatini ko‘radi.
>
> Menimcha, bu loyihaning eng qiziqarli va asosiy funksiyalaridan biri interaktiv xarita. Xaridor o‘ziga kerakli do‘konni tanlaganida, xaritada avtomatik ravishda o‘sha do‘kon joylashgan qavat ochilishi va uning joylashuvi qizil rang yoki nuqta bilan ko‘rsatilishi kerak. Xaridor qavatlarni qo‘lda almashtirishi va xaritani kattalashtirib ko‘rishi ham mumkin bo‘lishi kerak.
>
> Har bir do‘konning o‘z sahifasi yoki kartochkasi bo‘ladi. Unda do‘konning nomi, rasmi, nima sotishi, nechanchi qavatda joylashgani, ish vaqti, telefon raqami hamda Telegram kanaliga yoki botiga havola bo‘ladi. Xaridor saytning o‘zi orqali kerakli ma’lumotni olib, do‘kon bilan bevosita bog‘lana oladi.
>
> Bundan tashqari, alohida aksiyalar bo‘limi bo‘lishini istayman. Odamlar qaysi do‘konlarda qanday chegirmalar bo‘layotganini va ular qachongacha davom etishini ko‘ra olishlari kerak. Muddati tugagan aksiyalar avtomatik ravishda faol aksiyalar orasidan olib tashlanishi kerak.
>
> **Dizayn bo‘yicha fikrlarim**
>
> Saytga kirgan odamda yaxshi taassurot uyg‘onishini istayman. Dizayn zamonaviy, minimalistik va premium ko‘rinishda bo‘lishi kerak. Ortiqcha ranglar, keraksiz animatsiyalar yoki odamni chalg‘itadigan elementlar ko‘p bo‘lishini xohlamayman.
>
> Odam o‘ziga kerakli ma’lumotni ikki yoki uchta bosish orqali topa olsa, menimcha, bu yaxshi natija bo‘ladi.
>
> Sayt telefonda, planshetda va kompyuterda birdek qulay ishlashi kerak. Ayniqsa, telefondagi ko‘rinishiga katta e’tibor bermoqchiman, chunki savdo markaziga kelgan odam ko‘pincha telefonidan foydalanadi.
>
> **Do‘kon egalari uchun**
>
> Buyurtmachi do‘kon egalari o‘z mahsulotlarini Telegram bot orqali joylashtirishi, narxlarini yangilashi va aksiyalarini boshqarishi mumkin bo‘lishini ham istayapti.
>
> Menimcha, buni Telegram bot orqali yoki alohida ijarachi kabineti orqali amalga oshirish mumkin. Har bir do‘kon egasi faqat o‘z do‘koniga tegishli ma’lumotlarni boshqara olishi kerak. Boshqa do‘konlarning ma’lumotlarini o‘zgartira olmasligi kerak.
>
> Do‘kon egasi yangi ma’lumot kiritganida yoki mavjud ma’lumotni o‘zgartirganida, administrator uni tekshirib, tasdiqlaganidan keyin saytda chiqadigan qilish mumkin.
>
> Lekin vaqtimizni hisobga olib, ushbu qismni imkoniyatimizga qarab amalga oshirmoqchiman.
>
> **Savdo markazi ma’muriyati uchun**
>
> Ma’muriyat uchun alohida admin panel bo‘lishi kerak.
>
> Administrator tizimga kirib, yangi do‘kon qo‘shishi, mavjud do‘kon ma’lumotlarini tahrirlashi, o‘chirishi yoki faolsizlantirishi mumkin bo‘lishi kerak. Shuningdek, do‘konlarning kategoriyasi, qavati, joylashuvi va aksiyalarini boshqara olishi kerak.
>
> Men uchun muhim jihatlardan biri shuki, administrator admin panel orqali biror ma’lumotni yangilaganida, bu o‘zgarish veb-saytda ham, Telegram bot va Mini App’da ham aks etishi kerak.
>
> Agar vaqtimiz yetsa, oddiy analitika funksiyasini ham yaratishni istayman. Masalan, qaysi do‘konlar eng ko‘p qidirilganini, qaysi kategoriyalarga qiziqish yuqoriligini, do‘kon kartochkalari necha marta ko‘rilganini va aloqa havolalari necha marta bosilganini ko‘rsatish mumkin.
>
> Albatta, saytga kirgan odamlar soni bilan savdo markaziga jismonan tashrif buyurgan odamlar sonini aralashtirib yubormasligimiz kerak.
>
> **Telegram bot va Telegram Mini App**
>
> Men Telegram bot va Telegram Mini App qismini ham birinchi MVP ichiga kiritmoqchiman. Chunki bizda Telegram’dan ko‘p foydalaniladi va xaridor uchun Telegram ichidan chiqmasdan kerakli do‘konni topish juda qulay bo‘ladi deb o‘ylayman.
>
> Telegram botda do‘kon qidirish, kategoriyalarni ko‘rish, xaritani ochish, aksiyalar, savdo markazi haqida ma’lumot, ish vaqti, manzil va kontaktlar kabi asosiy funksiyalar bo‘lishini istayman.
>
> Telegram Mini App orqali esa odam veb-portalning asosiy imkoniyatlaridan Telegram ichida turib foydalanishi mumkin bo‘lishi kerak.
>
> Vaqtni tejash uchun bitta yaxshi adaptiv veb-portal yaratib, uni Telegram Mini App sifatida ham ishlatish mumkinmi, shuni Research fazasida yaxshilab o‘rganmoqchiman.
>
> Veb-sayt, Telegram bot va Mini App umumiy backend va bitta ma’lumotlar bazasidan foydalanishini taklif qilaman. Shu orqali kodlar takrorlanishini va ortiqcha ishni kamaytirishimiz mumkin deb o‘ylayman.
>
> Lekin hozircha texnologiyalar bo‘yicha yakuniy qaror qabul qilmayman. Buni Research va Planning fazalarida yaxshilab o‘rganib, bizga qulay va vaqtimizga mos variantni tanlaymiz.
>
> **Vaqtimiz va MVP hajmi**
>
> TZni o‘qib chiqqanimdan keyin tushundimki, aslida bu juda katta loyiha ekan. Buyurtmachining texnik topshirig‘ida bu loyiha professional jamoa uchun taxminan 8–13 haftaga mo‘ljallangan.
>
> Bizda esa intensive doirasida atigi yetti kun vaqt bor. Shuning uchun men asosiy e’tiborni kichik, sifatli va haqiqatan ishlaydigan MVP yaratishga qaratmoqchiman.
>
> Menga TZning 12-bo‘limidagi fikr ham yoqdi. U yerda dastlab 10–15 ta do‘kon va bitta qavat bilan pilot versiyani ishga tushirish tavsiya qilingan.
>
> Men ham shu yondashuvdan foydalanmoqchiman, lekin demo uchun ikkita qavat qilishni taklif qilaman. Chunki ikkita qavat orqali xaritada qavat almashtirish va kerakli do‘kon joylashgan qavatni avtomatik ochish funksiyasini ko‘rsatishimiz mumkin.
>
> Hozircha demo loyihamizda quyidagilar bo‘lishini tasavvur qilyapman.
>
> * 2 ta qavat.
> * 12 ta do‘kon.
> * 5 ta asosiy kategoriya.
> * O‘zbek va rus tillari.
> * Veb-portal.
> * Admin panel.
> * Telegram bot.
> * Telegram Mini App.
>
> Beshta asosiy kategoriya sifatida erkaklar kiyimi, ayollar kiyimi, bolalar kiyimi, oyoq kiyim va kosmetikani olishimiz mumkin.
>
> Haqiqiy savdo markazining qavat rejalari, do‘konlar ro‘yxati, logotipi, brandbook va professional rasmlari bizda mavjud bo‘lmagani uchun demo ma’lumotlardan foydalanamiz.
>
> Bularning barchasi bizning hozirgi taxminlarimiz. Buyurtmachi aniq tasdiqlamagan ma’lumotlarni `ASSUMPTION` deb belgilab borishimiz kerak.
>
> **Funksiyalarni ustuvorliklarga ajratish**
>
> Menimcha, biz barcha funksiyalarni uchta guruhga ajratib olsak, ishimiz ancha tartibli bo‘ladi.
>
> P0 — Eng muhim funksiyalar. Bular birinchi navbatda qilishimiz kerak bo‘lgan funksiyalar.
>
> * Zamonaviy va adaptiv bosh sahifa.
> * Savdo markazi haqida umumiy ma’lumot.
> * Do‘konlar katalogi.
> * Nom, kategoriya va qavat bo‘yicha qidiruv.
> * Ikkita SVG qavatdan iborat interaktiv xarita.
> * Do‘kon kartochkalari.
> * Telefon va Telegram orqali bog‘lanish.
> * Oddiy aksiyalar bo‘limi.
> * Aksiya muddatlarini boshqarish.
> * Telegram bot.
> * Telegram Mini App.
> * Xavfsiz login va asosiy CRUD funksiyalariga ega admin panel.
> * O‘zbek va rus tillari.
>
> P1 — Vaqtimiz yetsa qo‘shadigan funksiyalar
>
> * Oddiy analitika.
> * Ijarachilar uchun alohida kabinet.
> * Ijarachilar kiritgan o‘zgarishlarni tasdiqlash yoki rad etish.
> * Administrator harakatlari tarixini saqlash.
>
> P2 — Keyingi versiyalarda qiladigan funksiyalar
>
> * CSV va Excel orqali ma’lumotlarni import qilish.
> * QR kod orqali navigatsiya.
> * To‘liq mahsulotlar katalogi.
> * Marketplace.
> * Onlayn buyurtmalar.
> * Onlayn to‘lovlar.
> * Yetkazib berish.
> * Loyalty dasturi.
> * CRM va POS integratsiyalari.
> * Murakkab analitika.
>
> Analitika, ijarachilar uchun rollar va nazorat funksiyalari asl TZda talab qilinganini tushunaman. Agar ularni keyingi versiyaga qoldiradigan bo‘lsak, nega bunday qaror qabul qilganimizni ham yozib qo‘yishimiz kerak. Bizning asosiy sababimiz yetti kunlik vaqt cheklovi.
>
> **Yetti kunlik ish rejam**
>
> Hozircha taxminan quyidagicha reja tuzdim.
>
> 1-kun — 21-dekabr. Brainstorm fazasini yakunlash, PRD tayyorlash, Research qilish, o‘xshash loyihalarni o‘rganish, texnologiyalarni solishtirish, arxitektura va keyingi ish bosqichlarini belgilash.
>
> 2-kun — 22-dekabr. Loyihaning frontend va backend asoslarini yaratish, ma’lumotlar bazasini tayyorlash, demo do‘konlarni kiritish, bosh sahifa va katalogni ishlab chiqish.
>
> 3-kun — 23-dekabr. Do‘konlarni qidirish, filtrlash, do‘kon kartochkalari va ikkita qavatli interaktiv SVG xaritani yaratish. Ularning telefonda ham to‘g‘ri ishlashini tekshirish.
>
> 4-kun — 24-dekabr. Admin panel, autentifikatsiya, do‘konlarni qo‘shish, tahrirlash va o‘chirish funksiyalarini yaratish. Aksiyalar bo‘limini ham shu bosqichda amalga oshirish.
>
> 5-kun — 25-dekabr. Telegram bot va Telegram Mini App qismini qilish, ularni umumiy ma’lumotlar bazasi bilan bog‘lash, ikki til va barcha integratsiyalarni tekshirish.
>
> 6-kun — 26-dekabr. Loyihani yaxshilab test qilish, xatolarni tuzatish, xavfsizlikni tekshirish va internetga deploy qilish. Telegram bot va Mini App’ni haqiqiy telefonda sinab ko‘rish.
>
> 7-kun — 27-dekabr. Yakuniy testlarni o‘tkazish, barcha hujjatlarni tekshirish, Portfolio tayyorlash, qisqacha demo video yozish va loyihani topshirish.
>
> Lekin bu shunchaki taxminiy reja. Men har bir ishni aynan belgilangan kunigacha kutib o‘tirishni xohlamayman. Claude Pro yordamida bir kunda qancha ishni sifatli bajarishga ulgursak, shuncha ishni qilamiz.
>
> Masalan, ikkinchi va uchinchi kun uchun rejalashtirgan ishlarimizni bir kunda tugata olsak, darhol keyingi ishga o‘tamiz. Agar ko‘proq vaqtimiz qolsa, P1 guruhidagi funksiyalarni ham amalga oshirishga harakat qilamiz.
>
> Muhimi, shoshilib ishlamaydigan yoki tushunmaydigan kodlarni yig‘ib tashlamasligimiz kerak. Har bir bosqichda nima qilganimizni tekshirib, tushunib, keyingisiga o‘tmoqchiman. Shu bilan birga, ustoz belgilagan fazalar tartibini ham saqlashimiz kerak.
>
> Bizning oxirgi muddatimiz 27-dekabr, Toshkent vaqti bilan soat 23:59.
>
> **Xavfsizlik va sifat**
>
> Vaqtimiz kam bo‘lsa ham, xavfsizlik masalasini e’tiborsiz qoldirmoqchi emasman.
>
> Admin panelga xavfsiz kirish, backend darajasida foydalanuvchining huquqlarini tekshirish, ma’lumotlarni validatsiya qilish, API kalitlari va parollarni himoyalash kabi asosiy talablarni bajarishimiz kerak.
>
> Telegram bot tokeni, API kalitlari, parollar va `.env` fayllari GitHub repositoryga chiqib ketmasligi kerak.
>
> Sayt va Telegram Mini App ishlaydigan HTTPS havolaga ega bo‘lishi kerak.
>
> Qidiruv, filtrlar, qavat almashtirish, xaritada to‘g‘ri do‘konni ko‘rsatish, ikki til, aksiya muddatlari va Telegram integratsiyasi kabi asosiy funksiyalarni test qilishimiz kerak.
>
> To‘liq production darajasidagi ikki faktorli autentifikatsiya, monitoring, avtomatik backup va 99,5 foizlik xizmat mavjudligi kabi talablarni yetti kun ichida to‘liq amalga oshirishga ulgurmasligimiz mumkin. Shunday bo‘lsa, ularni ham hujjatlarda ochiq yozib qo‘yamiz.
>
> **Intensive davomida nimaga erishmoqchiman?**
>
> Mening maqsadim bu loyihani oxirigacha olib borish bilan birga professional dasturchilar loyihalarni qanday boshlashi, rejalashtirishi, rivojlantirishi va yakunlashini ham o‘rganish.
>
> Shuning uchun ustoz belgilagan oltita fazani tartib bilan bajarishni istayman.
>
> 1. Brainstorm.
> 2. Research.
> 3. Planning.
> 4. Build.
> 5. Ship.
> 6. Reflect.
>
> Har bir fazada kerakli hujjatlarni yozib borishimiz kerak. Brainstorm xulosalari, ochiq savollar, PRD, Research, Architecture, Stages va Decisions fayllari ham tartibli bo‘lishini istayman.
>
> Git orqali kichik-kichik commitlar qilishni, branch ochishni, Pull Request yaratishni, o‘zgarishlarni tekshirishni, merge qilishni va loyiha versiyalarini yuritishni ham amalda o‘rganmoqchiman.
>
> AI bilan ishlash jarayonidagi promptlarimizni saqlab borishimiz, qayerda xato qilganimizni va nimalarni o‘rganganimizni yozishimiz, AI xarajatlarini qayd qilishimiz va o‘sishimizni tahlil qilishimiz kerak.
>
> Har bir muhim qarorni nima uchun qabul qilayotganimizni tushunishni istayman. Masalan, nima uchun biror texnologiyani tanladik, uning qanday alternativalari bor edi va nima uchun aynan shu yechim bizning loyihamizga mos keldi.
>
> Yakunida menda ishlaydigan veb-sayt, Telegram bot, Telegram Mini App, admin panel, tartibli GitHub repository, to‘ldirilgan hujjatlar va o‘z tajribam asosida yozilgan Portfolio bo‘lishini xohlayman.
>
> Men uchun bu intensive o‘zimni sinab ko‘rish, haqiqiy buyurtmachi talablarini tushunish, vaqt cheklovida to‘g‘ri qarorlar qabul qilish va AI yordamida professional loyiha yaratish jarayonini o‘rganish imkoniyatidir.
