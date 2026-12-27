# Bilim bo'shliqlari jurnali (Learning log)

> AI siz so'ramagan texnik qaror qilganda yoki siz bilmagan narsa chiqqanda shu yerga yozadi.
> Bu fayl portfoliongizning eng qimmatli qismi: u nimani **o'rganganingizni** ko'rsatadi.
> `savol` buyrug'i bilan `needs review` mavzulari bo'yicha o'zingizni tekshiring.

<!-- Format:
## YYYY-MM-DD — <Mavzu> (masalan: SQLite va PostgreSQL)
- **Faza / stage:**
- **Qaror / vaziyat:** nima bo'ldi
- **Nega:** oddiy tilda tushuntirish
- **Muqobil:** nima tanlanmadi va qachon u yaxshiroq bo'lardi
- **Tekshiruv savoli:** ...
- **Holat:** needs review | understood
-->

## 2026-12-27 — Til tugmasi: havola yoki tugma (link va button)
- **Faza / stage:** 4 (UZ | RU tugmasi)
- **Qaror / vaziyat:** Til tugmasi ko'rinishidan toggle, lekin ichida oddiy `<a href>` havola. JavaScript faqat yashil doirani suradi.
- **Nega:** Har bir til alohida manzil (/uz, /ru). Boshqa manzilga olib boradigan narsa havola bo'lishi kerak: JavaScript yuklanmasa ham ishlaydi, yangi oynada ochiladi, qidiruv tizimi ham uni ko'radi.
- **Muqobil:** `<button>` va JavaScript: sahifa manzili o'zgarmaydigan narsalar uchun to'g'ri (masalan, qorni to'xtatish tugmasi).
- **Tekshiruv savoli:** Qorni to'xtatish nega `<button>`, til almashtirish esa nega `<a>`?
- **Holat:** needs review

## 2026-12-27 — Aniqlik va topuvchanlik (precision va recall)
- **Faza / stage:** 4 (Smart Search 2.0)
- **Qaror / vaziyat:** Qidiruv ikki xil ro'yxatda o'lchandi: topilishi kerak bo'lgan 68 ta so'rov va hech narsa chiqmasligi kerak bo'lgan 116 ta so'z.
- **Nega:** Faqat birinchisi o'lchansa, "hamma narsaga hamma do'konni ko'rsatadigan" qidiruv 100% olardi. Ikkinchisi yolg'on natijani ushlaydi. Birini yaxshilash ko'pincha ikkinchisini yomonlashtiradi, shuning uchun shubhali holatda natija emas, savol chiqadi.
- **Muqobil:** Faqat ko'z bilan bir nechta so'zni sinash: tez, lekin bir tuzatish boshqa joyni buzganini ko'rsatmaydi.
- **Tekshiruv savoli:** Xatolar chegarasini hamma so'z uchun 3 ga ko'tarsak, ikki ro'yxatdagi sonlar qanday o'zgaradi?
- **Holat:** needs review

## 2026-12-27 — Imlo xatosini o'lchash: Damerau-Levenshtein
- **Faza / stage:** 4 (Smart Search 2.0, reja)
- **Qaror / vaziyat:** Hozirgi qidiruv hech narsa topmasa, so'z do'konlardagi so'zlar bilan harflar farqi bo'yicha solishtiriladi. Tayyor kutubxona (Fuse.js) olinmadi.
- **Nega:** Farq "nechta harfni qo'shish, o'chirish, almashtirish yoki o'rnini almashtirish kerak" degan son. Qoidasi aniq, kodi qisqa. Prototipda 116 ta aloqasiz so'zdan 2 tasida adashdi, Fuse.js esa 16 tasida.
- **Muqobil:** Fuse.js: minglab yozuvda va ko'p maydonda qulayroq. Tashqi qidiruv servisi: 24 do'kon uchun ortiqcha.
- **Tekshiruv savoli:** Nega 4 harfli so'zda 2 ta xatoga ruxsat bermaymiz, "krasovka"da esa beramiz?
- **Holat:** needs review

## 2026-12-27 — QR kod ichida nima bo'lishi kerak?
- **Faza / stage:** 4 (QR Navigation, 1.7.0)
- **Qaror / vaziyat:** Kodda faqat `<sayt>/q/1-03` manzili bor. Server bu raqamni 8 ta tasdiqlangan nuqta bilan solishtiradi.
- **Nega:** Devordagi qog'ozni masofadan o'zgartirib bo'lmaydi. Kod qisqa bo'lsa, manzil ortida nima ochilishini saytda istalgan payt o'zgartiramiz. Kodni hamma ko'radi, shuning uchun unda sir bo'lmasligi kerak.
- **Muqobil:** Butun yo'lni kodga yozish: bitta do'kon ko'chsa, hamma belgini qayta chop etish kerak bo'lardi.
- **Tekshiruv savoli:** Kimdir devorga `begona-sayt.uz/q/1-03` kodli qog'oz yopishtirsa, bizning skaner nima qiladi? Telefonning oddiy kamerasi-chi?
- **Holat:** needs review

## 2026-12-27 — Oxirgi aniq ma'lumot yutadi: QR nuqta va «Bordim»
- **Faza / stage:** 4 (QR Navigation, 1.7.0)
- **Qaror / vaziyat:** Yo'l odam oxirgi marta ma'lum bo'lgan joydan boshlanadi. QR skanerlansa, o'sha nuqtadan. Keyin do'konda «Bordim» bosilsa, o'sha do'kondan, QR belgisi olib tashlanadi.
- **Nega:** Odam yurib ketgan, eski nuqtadan chizilgan yo'l uni orqaga qaytarardi.
- **Muqobil:** Doim QR nuqtadan boshlash: birinchi do'kondan keyin yo'l noto'g'ri bo'lib qoladi.
- **Tekshiruv savoli:** Xaridor QR kodni skanerlab, keyin Gucci'da «Bordim» bossa, keyingi yo'l qayerdan boshlanishi kerak va nega? (27-dekabrda berildi, javob kutilmoqda)
- **Holat:** needs review

## 2026-12-27 — Kalit (feature flag) va qaytarib bo'lmaydigan qog'oz
- **Faza / stage:** 4 (QR Navigation, 1.7.0)
- **Qaror / vaziyat:** `QR_NAV` o'chiq bo'lsa tugmalar yo'qoladi, lekin `/q/...` manzili oddiy xaritani ochaveradi.
- **Nega:** Kodni orqaga qaytarish oson, devordagi belgilarni esa yo'q. O'chirilgan funksiya xaridorga xato sahifasini ko'rsatmasligi kerak.
- **Muqobil:** O'chiqda 404: kod soddaroq, lekin har bir belgi buzilgan havolaga aylanadi.
- **Tekshiruv savoli:** Nega belgilarni 1.7.0 chiqishidan oldin devorga yopishtirmaymiz?
- **Holat:** needs review

## 2026-12-26 — Holatni sahifa manzilida saqlash
- **Faza / stage:** 4 (1.0.2 dan keyingi yangilik)
- **Qaror / vaziyat:** Mijoz turgan joy bazaga ham, telefon xotirasiga ham yozilmaydi. U faqat manzilda turadi: `/uz/map?store=chicco&at=z-1-03`.
- **Nega:** Shunda havolani ulashsa yoki sahifani yangilasa, joy yo'qolmaydi, maxfiy ma'lumot esa saqlanmaydi. Keyin QR kod qilish ham oson: kod ichida shu manzil bo'ladi, xolos.
- **Muqobil:** Bazaga yozish: ortiqcha ma'lumot va rozilik so'rash kerak. Bir necha qurilmada bir xil holat kerak bo'lsa, baza yaxshiroq.
- **Tekshiruv savoli:** Nega QR kod uchun yangi sahifa yoki baza jadvali kerak emas?

## 2026-12-27 — Foiz nimadan olinadi? (kogorta)
- **Faza / stage:** 4 (1.6.0)
- **Qaror / vaziyat:** Foydalanish darajasi "shu davrda berilgan kuponlarning qanchasi ishlatildi" deb hisoblanadi, "shu davrda ishlatilgan / shu davrda berilgan" deb emas.
- **Nega:** Bu hafta 10 ta kupon berilib, o'tgan hafta olinganlardan 30 tasi ishlatilsa, ikkinchi usul 300% ko'rsatadi. Birinchi usulda surat va maxraj bir xil kuponlar. Bir davrda boshlagan guruhni kuzatish "kogorta" deyiladi.
- **Muqobil:** Kunlik tushumni bilish uchun ishlatilgan kuni bo'yicha sanash to'g'ri, shuning uchun grafikda shunday.
- **Tekshiruv savoli:** Nega bugun berilgan kuponlarning darajasi ertaga o'sishi mumkin, o'tgan yilniki esa yo'q?
- **Holat:** needs review

## 2026-12-27 — Har 30 soniyada yangi QR, lekin internetsiz (TOTP)
- **Faza / stage:** 4 (1.5.0). Pastdagi "QR ichidagi `#` va skrinshot" yozuvidagi "QR o'zgarmaydi" qarorining o'rniga
- **Qaror / vaziyat:** Telefon va server bitta maxfiy kalitni biladi. Ikkalasi "kalit + hozirgi yarim daqiqa" dan bir xil 4 raqam hisoblaydi.
- **Nega:** Raqamlar tarmoqdan kelmaydi, shuning uchun kassada internet bo'lmasa ham almashadi. Skrinshot esa bir daqiqada eskiradi. Bank ilovalaridagi 6 xonali kod ham shunday ishlaydi.
- **Muqobil:** Serverdan har 30 soniyada yangi kod olish: soddaroq, lekin internet uzilsa kupon ishlamaydi.
- **Tekshiruv savoli:** Telefon soati 5 daqiqa oldinda bo'lsa, raqamlar nega baribir to'g'ri chiqadi?
- **Holat:** needs review

## 2026-12-27 — Aloqa uzilsa, qayta bosish xavfsizmi? (idempotentlik)
- **Faza / stage:** 4 (1.5.0)
- **Qaror / vaziyat:** Tekshirishda kassir bitta amal raqami yozilgan chipta oladi, tasdiqlash shu raqam bilan ketadi.
- **Nega:** Server ishlatib bo'lgan, javob yo'lda yo'qolgan bo'lishi mumkin. O'sha raqam bilan qayta kelsa, server "bu o'sha amal" deb eski javobni beradi va kassir "allaqachon ishlatilgan" degan qo'rqinchli xabarni ko'rmaydi.
- **Muqobil:** Tugmani bir bosishda o'chirib qo'yish: javob yo'qolganda kassir nima bo'lganini bilmay qoladi.
- **Tekshiruv savoli:** Qaytarilgan amalning raqamini nega o'chirmay, saqlab qo'yamiz?
- **Holat:** needs review

## 2026-12-27 — Limit himoyami yoki qurolmi?
- **Faza / stage:** 4 (1.5.0, mustaqil tekshiruv topdi)
- **Qaror / vaziyat:** "5 ta xato paroldan keyin login yopiladi" qoidasi kassirlardan olib tashlandi, tizimga kirgan kassir esa manzil bo'yicha emas, o'z raqami bo'yicha sanaladi.
- **Nega:** Begona odam ataylab 5 marta xato yozib, kassirni ishdan to'xtata olardi. Parolni tizim yaratadi (12 tasodifiy belgi), uni topib bo'lmaydi, demak bu limit himoya bermay, faqat zarar keltirardi.
- **Muqobil:** Admin'da limit qoladi: u parolni o'zi tanlaydi, oson parol bo'lishi mumkin.
- **Tekshiruv savoli:** Savdo markazi Wi-Fi'sida hamma bitta manzildan chiqsa, manzil bo'yicha limit kimga zarar qiladi?
- **Holat:** needs review

## 2026-12-27 — Ikki kassa, bitta kupon: atomik yangilash
- **Faza / stage:** 3 (kuponlar rejasi)
- **Qaror / vaziyat:** Kupon "holati faol bo'lsa, ishlatilgan deb belgila" degan bitta buyruq bilan ishlatiladi.
- **Nega:** Avval o'qib, keyin yozsak, orada bo'sh lahza qoladi va ikki kassa ham "faol" deb o'qib ulguradi. Bitta buyruqda tekshirish va yozish bo'linmaydi.
- **Muqobil:** Tranzaksiya: bir nechta hujjat birga o'zgarganda kerak (kupon berishda shunday). Bitta hujjatga u ortiqcha.
- **Tekshiruv savoli:** Ikki kassir bitta kuponni bir vaqtda tasdiqlasa, nega "avval o'qib tekshir, keyin yoz" yetarli emas?
- **Holat:** needs review

## 2026-12-27 — Bir kishiga bitta, lekin raqamini saqlamasdan (HMAC)
- **Faza / stage:** 3 (kuponlar rejasi)
- **Qaror / vaziyat:** Bazada Telegram raqami emas, undan va kampaniyadan maxfiy kalit bilan olingan iz turishi taklif qilindi.
- **Nega:** Bir odam har safar bir xil iz beradi, shuning uchun unique index ikkinchi kuponni to'xtatadi. Baza o'g'irlansa, kalitsiz raqamni tiklab bo'lmaydi.
- **Muqobil:** Oddiy hash: Telegram raqamlari oson sanab chiqiladi, hammasini hash qilib solishtirsa, kimligi topiladi.
- **Tekshiruv savoli:** Nega raqamni oddiy SHA-256 bilan yashirish yetarli emas?
- **Holat:** needs review

## 2026-12-27 — Kassir nega adminlar jadvalida emas
- **Faza / stage:** 3 (kuponlar rejasi)
- **Qaror / vaziyat:** Kassirlar uchun alohida jadval, alohida cookie va alohida manzil taklif qilindi.
- **Nega:** Hozirgi tekshiruv faqat "admin bormi" deb so'raydi, rolini so'ramaydi. Bir jadvalda bo'lsa, bitta unutilgan tekshiruv kassirga butun panelni ochardi.
- **Muqobil:** Bitta jadval va rollar: rollar ko'payganda qulay, lekin har sahifada rol tekshiruvi shart.
- **Tekshiruv savoli:** Kassirning do'konini nega formadan emas, sessiyadan olamiz?
- **Holat:** needs review

## 2026-12-27 — QR ichidagi `#` va skrinshot
- **Faza / stage:** 3 (kuponlar rejasi)
- **Qaror / vaziyat:** QR o'zgarmaydi, kod havolada `#` dan keyin turadi, uni faqat tizimga kirgan kassir ishlata oladi.
- **Nega:** `#` dan keyingi qismni brauzer serverga yubormaydi, kod jurnallarga tushmaydi. Skrinshotni to'sib bo'lmaydi, lekin kupon bir marta ishlagani uchun do'kon ikki marta chegirma bermaydi.
- **Muqobil:** Har 30 soniyada yangilanadigan QR: skrinshot eskiradi, lekin kassada internet kerak va kodni qo'lda yozib bo'lmaydi.
- **Tekshiruv savoli:** Skrinshot ikki do'stga ham yuborilsa va ikkalasi kassaga kelsa, nima bo'ladi?
- **Holat:** needs review

## 2026-12-26 — Issiqlik xaritasi: rang nimaga nisbatan?
- **Faza / stage:** 4 (1.4.0)
- **Qaror / vaziyat:** Do'kon rangi butun savdo markazida eng ko'p tanlangan do'konga nisbatan olinadi, qat'iy songa nisbatan emas.
- **Nega:** "40 dan ko'pi qizil" desak, mijoz ko'paygach hamma do'kon qizil bo'lib qoladi. Nisbat esa tashrif kam bo'lganda ham, ko'p bo'lganda ham ishlaydi.
- **Muqobil:** Har qavatni alohida solishtirish: unda 2-qavatdagi qizil 1-qavatdagi sariqdan kam bo'lishi mumkin va admin adashadi.
- **Tekshiruv savoli:** Dior 60 marta, Nike 30 marta tanlangan. Ertaga ikkalasi ham ikki barobar ko'paysa, ranglari o'zgaradimi?
- **Holat:** needs review

## 2026-12-26 — "Nol" va "noma'lum" bir narsa emas
- **Faza / stage:** 4 (1.3.0)
- **Qaror / vaziyat:** Soatlik grafikda hali kelmagan soatlar va hisoblash boshlanmagan kunlar bo'sh qoldiriladi, nol qilib chizilmaydi.
- **Nega:** Nol "hech kim kirmadi" degani. Hisoblanmagan kunni nol deb ko'rsatsak, ertasi kuni saytga talab keskin oshgandek ko'rinadi va noto'g'ri qaror chiqadi.
- **Muqobil:** Hamma bo'sh joyni nolga to'ldirish: kod soddaroq, lekin grafik yolg'on gapiradi.
- **Tekshiruv savoli:** Statistika 26-dekabrda yoqildi. Oylik grafikda dekabr yanvardan ancha past chiqsa, bundan "yanvarda mijoz ko'paydi" deyish mumkinmi?
- **Holat:** needs review

## 2026-12-26 — Shaxsiy bo'lim va hammaga bitta nusxa
- **Faza / stage:** 4 (1.2.0)
- **Qaror / vaziyat:** Bosh sahifa Vercel'da hamma uchun bitta tayyor nusxa bo'lib turadi. "Siz uchun" bo'limini esa brauzer alohida so'rab oladi.
- **Nega:** Bo'lim sahifaning ichida yasalsa, birinchi mehmonning tanlovi hammaga ko'rinib qolardi yoki tayyor nusxadan voz kechib, sahifani sekinlashtirish kerak bo'lardi.
- **Muqobil:** Har mehmonga sahifani alohida yasash: login bor saytlarda shunday qilinadi, lekin sekinroq.
- **Tekshiruv savoli:** Bosh sahifaga cookie'dagi ismni server yozib qo'ysa va sahifa keshda tursa, keyingi mehmon nimani ko'radi?
- **Holat:** needs review

## 2026-12-26 — Tranzaksiya: ikki yozuv yoki birga, yoki umuman
- **Faza / stage:** 4 (1.1.0)
- **Qaror / vaziyat:** Hodisalar to'plamining raqami va kunlik sonlar bitta tranzaksiyada yoziladi.
- **Nega:** Avval raqam yozilib, keyin server to'xtab qolsa, qayta kelgan to'plam "sanalgan" deb tashlanadi va hodisa yo'qoladi. Tranzaksiyada chala yozuv qolmaydi.
- **Muqobil:** Ikki alohida yozuv: tezroq, lekin o'rtada uzilsa noto'g'ri. Bitta hujjatga yozish yetsa, tranzaksiya kerak emas.
- **Tekshiruv savoli:** Raqam yozildi-yu, sonlar oshmasdan server o'chdi. Tranzaksiya bo'lsa va bo'lmasa, to'plam qayta kelganda nima bo'ladi?
- **Holat:** needs review

## 2026-12-26 — Javobdan keyingi ish: `waitUntil`
- **Faza / stage:** 4 (1.1.0)
- **Qaror / vaziyat:** Bot avval javob beradi, statistikani keyin yozadi va bu ishni Vercel'ning `waitUntil` funksiyasiga topshiradi.
- **Nega:** Vercel javob ketishi bilan serverni to'xtatib qo'yishi mumkin. `waitUntil` "shu ish tugaguncha kut" deydi, foydalanuvchi esa kutmaydi.
- **Muqobil:** Javobdan oldin yozish: ishonchli, lekin bot sekinlashadi.
- **Tekshiruv savoli:** Nega oddiy `await`siz chaqiruv kompyuteringizda ishlaydi, Vercel'da esa yo'qolishi mumkin?
- **Holat:** needs review

## 2026-12-26 — Yashil test va haqiqiy ma'lumot
- **Faza / stage:** 4 (Stage 6)
- **Qaror / vaziyat:** 388 ta test o'tgan bo'lsa ham, jonli saytda "do'kon" deb qidirilganda natija bo'sh chiqdi. Yakuniy sinovda jonli saytning o'zi ham tekshirildi.
- **Nega:** Test o'z namunaviy do'konlarini ishlatadi ("Do'kon Markazi"). Jonli bazadagi nomlar esa keyin o'zgargan. Kod to'g'ri edi, kutilgan natija esa yo'q.
- **Muqobil:** Faqat avtomatik testlarga ishonish: tez, lekin ma'lumot o'zgarganini ko'rmaydi.
- **Tekshiruv savoli:** Nega test "do'kon" ni topdi, jonli sayt esa topmadi?
- **Holat:** needs review

## 2026-12-25 — Webhook: javob kodi "qabul qildim" degani
- **Faza / stage:** 4 (Stage 5)
- **Qaror / vaziyat:** Bot xabarni qayta ishlay boshlagan bo'lsa, Telegram sekin ishlasa ham 200 qaytaramiz. Faqat "foydalanuvchi botni blokladi" xabarini bazaga yozib bo'lmasa 503 beramiz.
- **Nega:** Telegram 200 dan boshqa javob olsa, o'sha xabarni qayta yuboradi. Bu do'kon rasmini ikki marta ko'rsatadi, lekin o'chirish so'rovi uchun aynan foydali: ikki marta o'chirish zarar qilmaydi (idempotent).
- **Muqobil:** Har xabar raqamini bazaga yozib, takrorini tashlab yuborish. To'lov kabi ikki marta bajarilsa zarar qiladigan ishlarda shu usul kerak.
- **Tekshiruv savoli:** Nega "blokladi" xabari uchun 503 yaxshi, do'kon qidirish uchun esa yomon?
- **Holat:** needs review

## 2026-12-25 — Content-Security-Policy va xesh
- **Faza / stage:** 4 (Stage 5)
- **Qaror / vaziyat:** Brauzerga qaysi skriptlar ishlashi mumkinligini sarlavhada aytamiz: o'z fayllarimiz, telegram.org va sahifa ichidagi ikkita skript (matnining xeshi bilan).
- **Nega:** Kimdir sahifaga begona skript qo'sha olsa ham, uning xeshi ro'yxatda yo'q va brauzer uni ishga tushirmaydi. Bu ikkinchi himoya, birinchisi matnni escape qilish.
- **Muqobil:** Har so'rovda yangi tasodifiy belgi (nonce). Bizda Vercel sahifani saqlab turadi, belgi hamma uchun bir xil bo'lib qolardi.
- **Tekshiruv savoli:** `views/inline/` dagi skriptning bitta harfi o'zgarsa, xesh bilan nima bo'ladi va buni kim hisoblaydi?
- **Holat:** needs review

## 2026-12-25 — Brauzerning o'zi ochadigan oyna: `popover`
- **Faza / stage:** 4 (Stage 4)
- **Qaror / vaziyat:** Telefondagi menyu va "O'chirilsinmi?" oynasi JavaScript'siz, HTML'dagi `popover` atributi bilan ochiladi.
- **Nega:** Brauzer oynani o'zi ochadi, Escape yoki chetini bosganda yopadi. Skript yuklanmasa ham o'chirishdan oldin savol chiqadi.
- **Muqobil:** Tayyor kutubxona (sayt og'irlashadi) yoki o'zimiz yozgan skript (yopish va klaviatura uchun ko'p kod).
- **Tekshiruv savoli:** Nega "O'chirilsinmi?" oynasi faqat JavaScript bilan ishlasa xavfli bo'lardi?
- **Holat:** needs review

## 2026-12-25 — Telefon uchun kichraytirish emas, qayta joylashtirish
- **Faza / stage:** 4 (Stage 3)
- **Qaror / vaziyat:** Telefonda xarita keng emas, tik chiziladi. Server ikkala chizmani yuboradi, CSS bittasini ko'rsatadi.
- **Nega:** Keng chizma telefon enidan 2,4 barobar katta edi. Shunchaki kichraytirilsa, do'kon nomlari taxminan 7 px bo'lib qolardi.
- **Muqobil:** Bitta chizma va ko'p surish, yoki faqat kerakli chizmani JavaScript bilan olish. Ikkinchisi JavaScript'siz ishlamaydi, tejash esa atigi 1,6 KB.
- **Tekshiruv savoli:** Nega ikkala chizmani ham sahifaga yozdik, faqat telefonga mosini emas?
- **Holat:** needs review

## 2026-12-25 — `position: sticky` va `position: fixed`
- **Faza / stage:** 4 (Stage 3)
- **Qaror / vaziyat:** Telefonda do'kon kartochkasi xaritaning pastiga `sticky` bilan yopishadi.
- **Nega:** `sticky` element sahifadagi o'z joyini saqlaydi: ochilganda sahifa sakramaydi, xarita tugaganda kartochka ham u bilan ketadi. `fixed` esa butun sahifa bo'ylab ekranda qolib ketardi.
- **Muqobil:** `fixed` va qachon yashirishni hisoblaydigan skript. Har sahifada doim turadigan narsaga (masalan, robotcha) `fixed` mosroq.
- **Tekshiruv savoli:** Bosh sahifada xaritadan pastga tushsangiz, kartochka nega ekranda qolib ketmaydi?
- **Holat:** needs review

## 2026-12-25 — `<details>`: JavaScript'siz ochiladigan oyna
- **Faza / stage:** 4 (Stage 3)
- **Qaror / vaziyat:** Robotcha oynasi `<details>` va `<summary>` bilan qilindi. `helper.js` faqat qulaylik qo'shadi: Esc yoki chetga bosganda yopadi.
- **Nega:** Ochish va yopishni brauzerning o'zi biladi, klaviatura va ekran o'quvchi dastur ham tushunadi. Skript yuklanmasa ham tugmalar ishlaydi.
- **Muqobil:** `<div>` va o'z skriptimiz: to'liq erkinlik, lekin klaviatura va fokusni o'zimiz yozamiz. Sahifani to'sadigan oynaga `<dialog>` mosroq.
- **Tekshiruv savoli:** `helper.js` yuklanmasa, robotchada nima ishlaydi va nima ishlamaydi?
- **Holat:** needs review

## 2026-12-24 — Autoplay siyosati: brauzer videoni rad etishi mumkin
- **Faza / stage:** 4 (Stage 2 tuzatishi)
- **Qaror / vaziyat:** `play()` rad etilsa, kod qayta urinadi va shu orada harakatli WebP rasm ko'rsatadi.
- **Nega:** `play()` buyruq emas, so'rov: u Promise qaytaradi va brauzer uni `NotAllowedError` bilan rad etishi mumkin. Low Power Mode'da WebKit ovozsiz videoni ham o'zi boshlamaydi. Rasmga esa ruxsat kerak emas.
- **Muqobil:** Rasmni CSS bilan sekin kattalashtirish: og'irligi yo'q, lekin kamera harakati ko'rinmaydi.
- **Tekshiruv savoli:** Nega `AbortError` bo'lganda zaxira rasmni ko'rsatmaymiz, `NotAllowedError` bo'lganda esa ko'rsatamiz?
- **Holat:** needs review

## 2026-12-20 — MVP hajmini ustuvorliklar (P0/P1/P2) bilan kesish
- **Faza / stage:** 1 (Brainstorm)
- **Qaror / vaziyat:** TZ 8–13 haftalik ish, bizda 7 kun. Dasturchi funksiyalarni P0 (shart), P1 (vaqt yetsa), P2 (keyin) ga ajratdi; AI shu qarorni `docs/decisions.md` ga yozdi va TZ dan nimalar surilganini jadvalga soldi.
- **Nega:** Hamma narsani yarim qilgandan ko'ra, kichik narsani to'liq ishlaydigan qilish yaxshi. Qoldirilgan narsaning sababini yozib qo'yish buyurtmachiga "nega yo'q?" savoliga javob beradi.
- **Muqobil:** Hammasini boshlab, vaqt tugaganda tashlab ketish. Jamoa va ko'p haftalik loyihada bu ishlashi mumkin, bizda yo'q.
- **Tekshiruv savoli:** Nega audit logni P1 dan P0 ga ko'chirdik? (Javob: TZ uni admin panelning qabul mezoni qilgan va oddiy shakli arzon.)
- **Holat:** needs review

## 2026-12-20 — Qidiruvni normallashtirish (search normalisation)
- **Faza / stage:** 1 (Brainstorm)
- **Qaror / vaziyat:** Qidiruv matni va nomlar yagona shaklga keltiriladi: do'kon = dokon = дўкон, sharf = şarf. Aynan mos natijalar birinchi, normallashtirish orqali topilganlar keyin chiqadi.
- **Nega:** Foydalanuvchi qaysi klaviatura yoki yozuvda yozishini bilmaymiz; bir xil so'z turlicha yozilishi mumkin. Tartiblash esa ortiqcha natijalar xalaqit bermasligi uchun.
- **Muqobil:** Aynan moslikni qidirish (oddiy, lekin do'konlar topilmay qoladi). Amalga oshirish usuli Research'da o'rganiladi.
- **Tekshiruv savoli:** "dokon" deb qidirilganda nega "do'kon" topilishi kerak, va qaysi biri ro'yxatda birinchi turadi?
- **Holat:** needs review

## 2026-12-20 — ASSUMPTION va ochiq savol farqi
- **Faza / stage:** 1 (Brainstorm)
- **Qaror / vaziyat:** Buyurtmachiga savol bera olmaymiz. Shuning uchun har bir javobsiz joy `OPEN_QUESTIONS.md` ga yoziladi va PRD da taxmin sifatida **ASSUMPTION** deb belgilanadi (A1–A10).
- **Nega:** Taxmin yashirin qolsa, keyin "buni kim aytgan edi?" bo'lib qoladi. Belgilangan taxmin esa keyin tasdiqlanadi yoki o'zgartiriladi.
- **Muqobil:** Jimgina qaror qilish: tezroq, lekin xavfli.
- **Tekshiruv savoli:** PRD dagi qaysi gap buyurtmachidan, qaysi biri bizning taxminimiz? Qanday ajratamiz?
- **Holat:** needs review


## 2026-12-20 — Tadqiqot qanday qilinadi: rasmiy manba birinchi
- **Faza / stage:** 2 (Research)
- **Qaror / vaziyat:** Har bir fakt uchun avval rasmiy hujjat (core.telegram.org, vercel.com/docs, neon.com/docs, gov.uz), keyin yangilik sayti, oxirida blog olindi; har biriga sana qo'yildi. Shu yo'l bilan "turk-uslubidagi harflar" aslida 2026-yil 21-oktabrda imzolangan rasmiy alifbo ekani topildi.
- **Nega:** AI xotirasi va bloglar eskiradi; bepul limitlar har oy o'zgaradi. Sana qo'yilgan manba keyin qayta tekshirishga imkon beradi.
- **Muqobil:** "Hamma Vercel ishlatadi" deb tekshirmasdan tanlash — tez, lekin masalan Render'ning bepul bazasi 30 kunda o'chishini bilmay qolardik.
- **Tekshiruv savoli:** Nega RESEARCH.md da narx va limitlar yonida sana turadi?
- **Holat:** needs review

## 2026-12-20 — Telegram Mini App ma'lumotini serverda tekshirish (initData, HMAC)
- **Faza / stage:** 2 (Research)
- **Qaror / vaziyat:** Mini App ochilganda Telegram `initData` beradi. Brauzerdagi `initDataUnsafe` ni har kim soxtalashtira oladi, shuning uchun server bot tokeni bilan HMAC-SHA256 hisoblab, `hash` bilan solishtiradi va eski `auth_date` ni rad etadi.
- **Nega:** "Foydalanuvchi o'zi kim ekanini aytadi" degan narsaga ishonib bo'lmaydi; imzo faqat bot tokeni egasida (bizning server) tekshiriladi.
- **Muqobil:** Ed25519 `signature` orqali bot tokenisiz tekshirish (uchinchi tomon servislar uchun).
- **Tekshiruv savoli:** Nega `initDataUnsafe` dagi user ID ga asoslanib admin huquqini berish xavfli?
- **Holat:** needs review

## 2026-12-20 — Bepul hosting: "uxlash" va "o'chib ketish" farqi
- **Faza / stage:** 2 (Research)
- **Qaror / vaziyat:** Vercel Hobby + Neon Free tavsiya qilindi. Render Free servisi 15 daqiqada uxlaydi (~1 daqiqada uyg'onadi), bepul Postgres esa 30 kundan keyin o'chadi; Supabase Free loyihasi bir hafta faolsiz bo'lsa pauza qilinadi; Neon 5 daqiqada uxlaydi, lekin ma'lumot saqlanadi.
- **Nega:** Topshirgandan keyin ham sayt va bot ishlab turishi kerak. Uxlash faqat birinchi so'rovni sekinlashtiradi, o'chib ketish esa demo'ni buzadi.
- **Muqobil:** Arzon VPS (oyiga bir necha dollar) — doim ishlaydi, lekin server sozlash, HTTPS va yangilanishlar o'zimizda.
- **Tekshiruv savoli:** Telegram bot webhook'i 1 daqiqa uyg'onadigan serverda nega muammo bo'ladi?
- **Holat:** needs review

## 2026-12-20 — Tanish stack va muddat: Express + server shablonlar yoki Next.js
- **Faza / stage:** 2 (Research)
- **Qaror / vaziyat:** Dasturchi Express va TypeScript ni bilishini aytdi. AI Express + EJS (server render) variantini Next.js bilan solishtirdi va 7 kunlik MVP uchun, React tajribasi bo'lmasa, Express ni tavsiya qildi.
- **Nega:** Qisqa muddatda eng katta xavf — yangi framework'ni o'rganish. Server render (HTML serverda tayyorlanadi) SEO talabini React'siz ham qoplaydi.
- **Muqobil:** Next.js — React komponentlar va SSR bir joyda; React tanish bo'lsa yaxshiroq. Express API + React SPA — SEO zaif va ikki qism.
- **Tekshiruv savoli:** SPA (React faqat brauzerda) bilan server render (EJS yoki Next.js) o'rtasidagi farq qidiruv tizimlari (SEO) uchun nimada?
- **Holat:** needs review

## 2026-12-20 — MongoDB yoki PostgreSQL: ma'lumot modeliga va muddatga qarab tanlash
- **Faza / stage:** 2 (Research)
- **Qaror / vaziyat:** Dasturchi MongoDB/Mongoose ni biladi. Bizning ma'lumot (12 do'kon, kategoriya, qavat, aksiya, audit log) kichik va oddiy bog'langan, qidiruv normallashtirish ilova kodida — shuning uchun MongoDB yetadi va vaqt tejaydi.
- **Nega:** Baza tanlash "qaysi biri zo'r" emas, "ma'lumot qanday bog'langan, kim biladi, muddat qancha" savoli. Serverless'da (Vercel) ulanish handler'dan tashqarida bir marta yaratiladi, aks holda har so'rov yangi ulanish ochib, limitni to'ldiradi.
- **Muqobil:** PostgreSQL — ko'p bog'langan ma'lumot (buyurtma, to'lov, hisobot) uchun kuchliroq; SQL keyingi loyihada o'rganiladi.
- **Tekshiruv savoli:** Nega Vercel'da Mongoose ulanishini har so'rov ichida `connect()` qilish xavfli?
- **Holat:** needs review

## 2026-12-20 — JWT ni qayerda saqlash kerak
- **Faza / stage:** 2 (Research)
- **Qaror / vaziyat:** Admin JWT tokeni `httpOnly`, `Secure`, `SameSite` cookie'da saqlanadi, `localStorage` da emas; login'da rate limiting.
- **Nega:** `localStorage` ni sahifadagi har qanday JS (XSS) o'qiy oladi; `httpOnly` cookie'ni JS o'qiy olmaydi.
- **Muqobil:** Server session (express-session + baza) — tokenni darhol bekor qilish osonroq, lekin qo'shimcha saqlash kerak.
- **Tekshiruv savoli:** `httpOnly` belgisi qanday hujumdan himoya qiladi?
- **Holat:** needs review

## 2026-12-20 — Webhook'ni secret_token bilan himoyalash
- **Faza / stage:** 2 (Research)
- **Qaror / vaziyat:** Telegram webhook URL ochiq internetda turadi, unga har kim POST yubora oladi. `setWebhook` da `secret_token` beriladi; Telegram uni har so'rovda `X-Telegram-Bot-Api-Secret-Token` sarlavhasida yuboradi, server mos kelmasa 401 qaytaradi.
- **Nega:** Aks holda begona odam soxta "update" yuborib, botni noto'g'ri ishlatishi mumkin.
- **Muqobil:** Telegram IP manzillarini tekshirish — ro'yxat o'zgarishi mumkin va Bot API hujjatida berilmagan; secret sarlavha soddaroq.
- **Tekshiruv savoli:** Nega `secret_token` kodga emas, `.env` ga yoziladi?
- **Javob (2026-12-27, so'zma-so'z):** "Sababi, .env fayl GitHubga yuklanmaydi, biz uni gitignore qilib qo'yamiz. Agar adashib kalitlar GitHubga yuklanilsa boshqa yo'llar bilan, ularni o'chirishni foydasi bo'lmaydi, sababi ular saqlanib qoladi eski commitda."
- **Holat:** understood (qo'shimcha: bunday kalit darrov yangisiga almashtiriladi)

## 2026-12-20 — Parolni xeshlash: Argon2id va bcrypt
- **Faza / stage:** 2 (Research)
- **Qaror / vaziyat:** OWASP bo'yicha admin paroli Argon2id bilan xeshlanadi; bcrypt eski tizimlar uchun va 72 baytdan uzun parolni kesib tashlaydi.
- **Nega:** Xesh sekin va xotira talab qiladigan bo'lsa, o'g'irlangan bazadan parollarni tanlab topish qimmatlashadi.
- **Muqobil:** bcrypt (work factor ≥10) — ko'p tutorial'larda, lekin OWASP endi birinchi tanlov sifatida ko'rsatmaydi.
- **Tekshiruv savoli:** Nega parolni shifrlash (encrypt) emas, xeshlash (hash) kerak?
- **Holat:** needs review

## 2026-12-20 — Qatlamli arxitektura: routes → controllers → services → models
- **Faza / stage:** 3 (Planning)
- **Qaror / vaziyat:** Qidiruv, aksiya muddati va audit log `services/` ga joylashtirildi; sayt, Mini App va bot bir xil service funksiyasini chaqiradi.
- **Nega:** Logika bitta joyda bo'lsa, natija hamma joyda bir xil (PRD F12) va uni bir marta test qilish yetadi. Controller faqat so'rovni o'qiydi va javob beradi.
- **Muqobil:** Hammasini route ichida yozish — kichik loyihada tezroq, lekin bot uchun kod takrorlanadi va test qilish qiyinlashadi.
- **Tekshiruv savoli:** Nega audit log yozuvi controller'da emas, service'da yoziladi?
- **Holat:** needs review

## 2026-12-20 — CSRF himoyasi: token + SameSite + Origin
- **Faza / stage:** 3 (Planning)
- **Qaror / vaziyat:** Admin formalarida imzolangan yashirin CSRF token, cookie `SameSite=Strict`, va `Origin` sarlavhasi tekshiruvi.
- **Nega:** Brauzer cookie'ni avtomatik yuboradi; begona sayt admin nomidan forma yuborishi mumkin (CSRF). OWASP bo'yicha asosiy himoya — token; SameSite faqat qo'shimcha qatlam (defense in depth).
- **Muqobil:** Faqat `SameSite` — oddiyroq, lekin OWASP yetarli demaydi (eski brauzerlar, GET orqali o'zgarishlar).
- **Tekshiruv savoli:** `httpOnly` cookie XSS dan himoya qiladi; CSRF dan nima uchun himoya qilmaydi?
- **Holat:** needs review

## 2026-12-20 — Til URL'da (/uz, /ru) va kontent { uz, ru } shaklida
- **Faza / stage:** 3 (Planning)
- **Qaror / vaziyat:** Har sahifa ikki manzilda: `/uz/stores/...` va `/ru/stores/...`; bazada matnlar `name: { uz, ru }`.
- **Nega:** Qidiruv tizimlari har tilni alohida sahifa sifatida ko'radi (SEO); ulashilgan havola tilni saqlaydi.
- **Muqobil:** Tilni cookie'da saqlash — oddiyroq, lekin Google faqat bitta tilni indekslaydi.
- **Tekshiruv savoli:** Agar ingliz tili qo'shilsa, ma'lumot modelida nima o'zgaradi?
- **Holat:** needs review

## 2026-12-20 — Test yiqilsa deploy chiqmasligi (release gate)
- **Faza / stage:** 3 (Planning)
- **Qaror / vaziyat:** Vercel build buyrug'i `npm test && npm run build`; testlar Vitest + Supertest bilan, baza `mongodb-memory-server` da.
- **Nega:** Buzilgan kod foydalanuvchiga yetib bormaydi (AGENTS.md 7). Test haqiqiy Atlas ma'lumotini buzmaydi va internetsiz ishlaydi.
- **Muqobil:** GitHub Actions — pull request'larda yaxshi, lekin Vercel baribir push'da deploy qiladi; ikkinchi dasturchi qo'shilganda qo'shiladi.
- **Tekshiruv savoli:** Nega testlar haqiqiy Atlas bazasiga emas, xotiradagi bazaga ulanadi?
- **Javob (2026-12-27, so'zma-so'z):** "Chunki test paytida haqiqiy bazadagi do'konlarni ham o'chirib yoki o'zgartirib yuborishimiz mumkin. Shunga testlar uchun alohida vaqtinchalik baza ochganmiz."
- **Holat:** understood

## 2026-12-20 — Vaqt zonasi: aksiya Toshkent vaqtida tugaydi
- **Faza / stage:** 3 (Planning)
- **Qaror / vaziyat:** Bazada sanalar UTC da; admin kiritgan tugash kuni Toshkent vaqti bilan 23:59:59 ga aylantiriladi. Muddat cron bilan emas, so'rov paytida filtrlanadi.
- **Nega:** Toshkent UTC+5. Agar faqat sana saqlansa, aksiya Toshkentda soat 05:00 da tugab qoladi.
- **Muqobil:** Har kuni ishlaydigan cron — yana bir qism, Vercel Hobby'da cheklangan va bir kungacha kechikadi.
- **Tekshiruv savoli:** 27-dekabr tugash sanasi bazada qaysi UTC vaqt bo'lib saqlanadi?
- **Holat:** needs review

## 2026-12-20 — Tranzaksiya: o'zgarish va audit yozuvi birga saqlanadi
- **Faza / stage:** 3 (Planning, audit'dan keyin)
- **Qaror / vaziyat:** Do'konni saqlash va audit log yozuvi bitta MongoDB tranzaksiyasida bajariladi.
- **Nega:** Ikki alohida yozuv orasida baza uzilsa, o'zgarish bor-u, logi yo'q holat chiqadi. Tranzaksiyada ikkalasi yoki hech biri saqlanadi.
- **Muqobil:** Ketma-ket ikki yozuv: oddiyroq, lekin log yo'qolishi mumkin. Tranzaksiya replica set talab qiladi, shuning uchun testda `MongoMemoryReplSet` kerak.
- **Tekshiruv savoli:** Nega rasm yuklashni tranzaksiya ichiga qo'ymaymiz?
- **Holat:** needs review

## 2026-12-20 — Partial unique index: bitta zonada bitta faol do'kon
- **Faza / stage:** 3 (Planning, audit'dan keyin)
- **Qaror / vaziyat:** `{ floorId, zoneId }` bo'yicha yagona indeks faqat `isActive: true` yozuvlarga qo'llanadi.
- **Nega:** "Joy bo'shmi?" degan kod tekshiruvi bir vaqtdagi ikki so'rovda ikkalasiga ham "ha" deydi (race condition). Indeksni baza o'zi majburlaydi.
- **Muqobil:** Faqat kod tekshiruvi. Oddiy (to'liq) unique indeks faolsiz do'konlarni ham zonada ushlab turardi.
- **Tekshiruv savoli:** Ikkita admin bir soniyada bitta zonaga do'kon qo'shsa nima bo'ladi?
- **Javob (2026-12-27, so'zma-so'z):** avval "bilmayman"; tushuntirishdan keyin, bitta email = bitta hisob misolida: "Faqat bu email bormi deb tekshirish emas, unique true qilib tekshirish ham kerak, shunda register qilish vaqtida bitta email bilan ikkita akkaunt ochib bo'lmaydi."
- **Holat:** understood (tushuntirishdan keyin, yangi misolga o'zi qo'lladi)

## 2026-12-20 — Serverless'da xotira keshi nega xavfli
- **Faza / stage:** 3 (Planning, audit'dan keyin)
- **Qaror / vaziyat:** 60 soniyalik kesh rejadan olib tashlandi; har so'rov bazadan o'qiydi.
- **Nega:** Vercel bir nechta nusxa ishga tushirishi mumkin va har birining o'z xotirasi bor. Birida keshni tozalash boshqasiga ta'sir qilmaydi, shuning uchun bir xil ma'lumot turli joyda turlicha ko'rinadi.
- **Muqobil:** Umumiy kesh servisi (Redis): 12 do'kon uchun ortiqcha.
- **Tekshiruv savoli:** Nega bu muammo bitta doimiy serverda bo'lmasdi?
- **Javob (2026-12-27, so'zma-so'z; savol: login urinishlari hisobi 3 nusxada alohida yoki bazada tursa nechta urinish bo'ladi?):** "Umumiy 15 ta saqlanadi agar har birini o'zini sahifasida saqlansa ushbu urinishlar undan keyin esa xatolik beradi. Agar mongodb da saqlansa 5 marta."
- **Holat:** understood (sonlari to'g'ri; sababi, umumiy hisob, qo'shib aytildi)

## 2026-12-20 — Sessiya versiyasi: logout'dan keyin eski token ishlamasligi
- **Faza / stage:** 3 (Planning, audit'dan keyin)
- **Qaror / vaziyat:** Admin yozuvida `sessionVersion` bor; JWT ichidagi `sv` bilan har so'rovda solishtiriladi, logout uni oshiradi.
- **Nega:** JWT o'zi serverda hech narsa eslamaydi; imzosi to'g'ri bo'lsa 8 soat yaroqli. Serverda bitta son saqlab, eski tokenlarni darhol bekor qilamiz.
- **Muqobil:** Bekor qilingan token ID lari ro'yxati (denylist).
- **Tekshiruv savoli:** Logout'dan keyin o'g'irlangan cookie nega endi ishlamaydi?
- **Holat:** needs review

## 2026-12-20 — Atlas'ni Vercel'ga ulash: nega 0.0.0.0/0 va u qanday xavf
- **Faza / stage:** 3 (Planning, audit'dan keyin)
- **Qaror / vaziyat:** Bepul demo uchun tarmoq ruxsati hamma uchun ochiladi; xavf alohida loyiha, faqat bitta bazaga huquqli foydalanuvchi va uzun parol bilan kamaytiriladi.
- **Nega:** Vercel chiqish IP manzillari o'zgaruvchan, doimiy IP faqat Pro rejada ($100/oy). Parol va huquq chegarasi endi asosiy himoya.
- **Muqobil:** Static IP yoki boshqa hosting: haqiqiy mijoz uchun to'g'ri yo'l.
- **Tekshiruv savoli:** Nega DB foydalanuvchiga `readWriteAnyDatabase` emas, faqat bitta bazaga `readWrite` beramiz?
- **Holat:** needs review

## 2026-12-20 — Shaxsiy ma'lumotni minimal saqlash va TTL indeks bilan avtomatik o'chirish
- **Faza / stage:** 3 (Planning)
- **Qaror / vaziyat:** Bot faqat chat ID, til va oxirgi faollik vaqtini saqlaydi; `lastActiveAt` ga 180 kunlik TTL indeks qo'yiladi, `/delete` bilan foydalanuvchi o'zi ham o'chira oladi.
- **Nega:** Saqlanmagan ma'lumot oshib ketmaydi va sizib chiqmaydi. TTL indeks (MongoDB o'zi eski yozuvni o'chiradi) kodda "tozalash skripti" yozishdan ishonchliroq. `lastActiveAt` ni 24 soatda bir marta yangilaymiz, aks holda har xabar bazaga yozuv bo'ladi va Atlas Free'ning 100 op/s limitiga yaqinlashamiz.
- **Muqobil:** Cron bilan tozalash: Vercel Hobby'da cheklangan va qo'shimcha qism.
- **Tekshiruv savoli:** Nega faollik vaqtini har xabarda emas, sutkada bir marta yozamiz?
- **Holat:** needs review

## 2026-12-20 — Xavfli taxminni birinchi kunda isbotlash
- **Faza / stage:** 3 (Planning)
- **Qaror / vaziyat:** Tranzaksiya va "deploy testdan o'tmasa chiqmaydi" taxminlari Stage 1 da amalda sinaladi; ishlamasa zaxira yo'l tayyor.
- **Nega:** Butun admin va audit dizayni shu taxminlarga tayanadi; 4-kunda bilib qolish hamma narsani buzadi. Erta sinash arzon, kech sinash qimmat.
- **Muqobil:** Hujjatga ishonib, kech sinash.
- **Tekshiruv savoli:** Nega `/health` baza uzilganda 503 qaytaradi, 200 emas?
- **Holat:** needs review

## 2026-12-21 — app.ts va dev.ts nega alohida
- **Faza / stage:** 4 (Build), Stage 1
- **Qaror / vaziyat:** `src/app.ts` ilovani yig'adi, lekin port ochmaydi. `src/dev.ts` uni faqat kompyuterimizda 3000-portda ishga tushiradi. 500 va 503 sahifalarini ko'rish uchun sinov manzillari (`/dev/error/...`) ham faqat `dev.ts` da.
- **Nega:** Vercel ilovani o'zi ishga tushiradi, testlar ham uni portsiz chaqira oladi. Sinov manzillari jonli saytga chiqib qolmaydi.
- **Muqobil:** Bitta faylda `app.listen()`: doimiy serverda (masalan, VPS) oddiyroq bo'lardi.
- **Tekshiruv savoli:** Nega `/dev/error/500` jonli saytda 404 qaytaradi?
- **Holat:** needs review

## 2026-12-21 — Eng yangi versiya har doim ham to'g'ri kelmaydi (engines)
- **Faza / stage:** 4 (Build), Stage 1
- **Qaror / vaziyat:** `express-handlebars` ning eng yangi 10.x versiyasi Node 26.14+ talab qiladi, bizda Node 24. Shuning uchun 9.0.6 o'rnatildi.
- **Nega:** Kutubxona `engines` maydonida qaysi Node bilan ishlashini aytadi. Mos kelmagan versiya o'rnatilishi mumkin, lekin ishlashiga kafolat yo'q.
- **Muqobil:** Node ni 26 ga ko'tarish: bitta kutubxona uchun butun muhitni o'zgartirish kerak bo'lardi.
- **Tekshiruv savoli:** `package.json` dagi `^9.0.6` yozuvi 10.0.0 ni o'rnatishga ruxsat beradimi?
- **Holat:** needs review

## 2026-12-21 — Express'da route tartibi
- **Faza / stage:** 4 (Build), Stage 1
- **Qaror / vaziyat:** `notFound` va `errorHandler` `app.ts` ning eng oxirida turadi.
- **Nega:** Express so'rovni tepadan pastga tekshiradi. `notFound` tepada tursa, mavjud manzillar ham 404 qaytaradi.
- **Muqobil:** Yo'q: "topilmadi" tekshiruvi barcha route'lardan keyin bo'lishi shart.
- **Tekshiruv savoli:** `notFound` ni tepaga qo'ysak nima bo'ladi?
- **Holat:** understood (dasturchi o'z so'zlari bilan to'g'ri tushuntirdi)

## 2026-12-21 — Bitta umumiy baza ulanishi va haqiqiy /health
- **Faza / stage:** 4 (Build), Stage 1
- **Qaror / vaziyat:** `db.ts` ulanishni bir marta ochib, hamma so'rovga beradi. Ulanish yiqilsa, eslab qolingan urinish o'chiriladi va keyingi so'rov qayta urinadi. `/health` bazaga `ping` yuboradi, 5 soniyada javob bo'lmasa 503.
- **Nega:** Har so'rovda yangi ulanish ochish sekin va Atlas limitini to'ldiradi. "Bir marta ulangandim" degani hozir ham ishlayapti degani emas.
- **Muqobil:** Server yonganda bir marta ulanish: doimiy serverda qulay, lekin Vercel funksiyasi istalgan payt qayta yonishi mumkin.
- **Tekshiruv savoli:** Ulanish xatosidan keyin saqlangan urinishni o'chirmasak nima bo'ladi?
- **Holat:** needs review

## 2026-12-21 — Model, seed va qayta ishga tushirsa zarar qilmaydigan skript
- **Faza / stage:** 4 (Build), Stage 1
- **Qaror / vaziyat:** Har bir ma'lumot turi uchun Mongoose modeli (qanday maydonlar, qaysilari majburiy). `npm run seed` yetishmagan demo yozuvlarni qo'shadi (`upsert` + `$setOnInsert`), borini o'zgartirmaydi. `_dev` bilan tugamagan bazaga `--live` siz yozmaydi.
- **Nega:** Skript ikki marta ishlasa do'konlar ko'payib ketmaydi va admin tahriri yo'qolmaydi. Tekshirildi: 2-marta 0 ta yozuv qo'shildi.
- **Muqobil:** Bazani tozalab qayta yozish: sodda, lekin haqiqiy ma'lumotni o'chirib yuboradi.
- **Tekshiruv savoli:** Admin do'kon telefonini o'zgartirsa va seed qayta ishlasa, telefon qaysi bo'lib qoladi?
- **Holat:** understood (dasturchi: seed faqat yo'q yozuvni qo'shadi, o'zgartirilgan telefon saqlanib qoladi)

## 2026-12-21 — Tranzaksiyani amalda isbotlash
- **Faza / stage:** 4 (Build), Stage 1
- **Qaror / vaziyat:** `npm run check:transaction` do'kon telefoni va jurnal yozuvini bitta tranzaksiyada saqlaydi, ikkinchi urinishda jurnalni ataylab yiqitadi. Telefon o'zgarmay qoldi.
- **Nega:** Admin va audit log shu kafolatga tayanadi, shuning uchun uni 1-bosqichda haqiqiy Atlas'da tekshirdik.
- **Muqobil:** Hujjatga ishonib, 4-bosqichda bilib qolish.
- **Tekshiruv savoli:** Tranzaksiya bo'lmasa, jurnal yozuvi yiqilganda telefon qanday holatda qolardi?
- **Holat:** needs review

## 2026-12-21 — Avtomatik testlar: Vitest, Supertest, memory server
- **Faza / stage:** 4 (Build), Stage 1
- **Qaror / vaziyat:** Vitest testlarni ishga tushiradi, Supertest ilovaga port ochmasdan so'rov yuboradi, mongodb-memory-server kompyuterda vaqtinchalik baza yaratadi.
- **Nega:** Har o'zgarishdan keyin hammasini qo'lda tekshirmaymiz, testlar Atlas'dagi ma'lumotga tegmaydi.
- **Muqobil:** Atlas'dagi alohida test bazasi: internet kerak, sekinroq va ma'lumot aralashib ketishi mumkin.
- **Tekshiruv savoli:** `/health` testi nega avval 503, keyin 200 kutadi?
- **Holat:** needs review

## 2026-12-21 — CI: GitHub Actions
- **Faza / stage:** 4 (Build), Stage 1
- **Qaror / vaziyat:** `.github/workflows/test.yml` har push'da GitHub'ning toza kompyuterida `npm ci`, `typecheck` va `npm test` ni ishga tushiradi.
- **Nega:** "Mening kompyuterimda ishlayapti" yetarli emas. Testlarni unutib qo'ysak ham, GitHub unutmaydi. Keyin Vercel yashil natijani kutib, shundan so'ng saytni yangilaydi.
- **Muqobil:** Faqat qo'lda `npm test`: bir marta unutilsa, buzuq kod saytga chiqadi.
- **Tekshiruv savoli:** CI da `npm install` emas, `npm ci` ishlatilishi nima beradi?
- **Holat:** needs review

## 2026-12-22 — Release gate'ni ataylab yiqilgan test bilan isbotlash
- **Faza / stage:** 4 (Build), Stage 1
- **Qaror / vaziyat:** Bitta test ataylab yiqitildi: CI qizil bo'ldi, Vercel yangi versiyani chiqarmadi, jonli `/health` eski commitni ko'rsatdi. `git revert` dan keyin yangi commit chiqdi.
- **Nega:** Sozlangan himoya sinab ko'rilmasa, ishlashiga ishonib bo'lmaydi.
- **Muqobil:** Testdan o'tgan versiyani qo'lda "Promote" qilish.
- **Tekshiruv savoli:** Nega `git reset` emas, `git revert` ishlatdik?
- **Holat:** needs review

## 2026-12-22 — Telegram webhook va mustaqil xavfsizlik tekshiruvi
- **Faza / stage:** 4 (Build), Stage 1
- **Qaror / vaziyat:** Jonli bot webhook bilan (Telegram bizga so'rov yuboradi), sinov bot polling bilan (bot o'zi so'raydi) ishlaydi. Webhook `secret_token` ni tekshiradi. Kodni yangi agent mustaqil ko'rib chiqdi va 4 ta past darajali kamchilik topdi.
- **Nega:** Webhook manzili ochiq internetda: sirsiz so'rov rad etilishi kerak. Muallif o'z xatosini ko'rmay qolishi mumkin.
- **Muqobil:** Jonli botda ham polling: Vercel funksiyasi doim yonib turmaydi, shuning uchun ishlamaydi.
- **Tekshiruv savoli:** Nega lokal sinovda jonli bot tokenini ishlatmaymiz?
- **Holat:** needs review

## 2026-12-22 — Zaxira faqat tiklab ko'rilganda ishonchli; trust proxy
- **Faza / stage:** 4 (Build), Stage 1
- **Qaror / vaziyat:** Jonli bazadan `mongodump` nusxasi vaqtinchalik lokal serverga tiklanib, hujjat va indekslar solishtirildi. Vercel'da bitta proxy'ga ishonildi (`trust proxy` = 1).
- **Nega:** Tiklanmaydigan nusxa foyda bermaydi. Login cheklovi IP bo'yicha ishlaydi, shuning uchun IP soxtalashtirilmasligi kerak.
- **Muqobil:** Faqat nusxa olib qo'yish; `trust proxy: true`.
- **Tekshiruv savoli:** Nega zaxirani jonli bazaning o'ziga emas, vaqtinchalik serverga tiklab sinadik?
- **Javob (2026-12-22):** Jonli bazaga tiklash jarayonida bor ma'lumotlarga zarar yetishi mumkin, shuning uchun avval vaqtinchalik bazada sinaldi.
- **Holat:** understood

## 2026-12-23 — Normallashtirishda amallar tartibi
- **Faza / stage:** 4 (Build), Stage 2
- **Qaror / vaziyat:** `normalize()` avval ş→sh, ç→ch qiladi, keyin kirillni lotinga o'giradi va faqat oxirida qolgan belgilarni (diakritika) olib tashlaydi.
- **Nega:** ş aslida "s + ostidagi belgi". Belgini birinchi olib tashlasak, "şarf" "sarf" bo'lib qoladi va "sharf" bilan mos kelmaydi. NFC esa bir xil ko'rinadigan, lekin kompyuterda turlicha saqlangan harflarni tenglashtiradi.
- **Muqobil:** Tayyor transliteratsiya kutubxonasi: o'zbekcha ў, қ, ғ, ҳ va ş, ç qoidalarini baribir o'zimiz tekshirishimiz kerak bo'lardi.
- **Tekshiruv savoli:** Diakritikalarni birinchi qadamda olib tashlasak, qaysi so'rov ishlamay qoladi va nega?
- **Holat:** needs review

## 2026-12-23 — Avval test, keyin kod (TDD)
- **Faza / stage:** 4 (Build), Stage 2
- **Qaror / vaziyat:** Qidiruv va aksiya testlari koddan oldin yozildi, yiqilishi ko'rildi, keyin kod yozildi. Kutilgan natijalar PRD dan qo'lda olindi.
- **Nega:** Test yiqilganini ko'rmasak, u haqiqatan biror narsani tekshirishini bilmaymiz. Kutilgan natijani kodning o'zidan olsak, xato kod ham "to'g'ri" bo'lib chiqadi.
- **Muqobil:** Koddan keyin test yozish: tezroq, lekin test mavjud xatoga moslashib qolishi mumkin.
- **Tekshiruv savoli:** Nega testdagi kutilgan qiymatni `normalize()` natijasidan nusxalash yomon fikr?
- **Holat:** needs review

## 2026-12-23 — Foydalanuvchi matni baza so'roviga kirmaydi
- **Faza / stage:** 4 (Build), Stage 2
- **Qaror / vaziyat:** Server faol do'konlarni filtr bilan oladi, matnni esa xotirada solishtiradi. Kategoriya va qavat `$eq` bilan yuboriladi.
- **Nega:** MongoDB'da `.*` regex sifatida hamma narsaga mos keladi, `{ $ne: ... }` esa filtrni aylanib o'tadi (NoSQL injection). Matn so'rovga kirmasa, bu xavf umuman yo'q. 12 ta do'konni solishtirish juda tez.
- **Muqobil:** `$regex` yoki Atlas Search: yuzlab va minglab do'konda kerak bo'ladi.
- **Tekshiruv savoli:** Qidiruvga `.*` yozilsa nima chiqishi kerak va nega?
- **Javob (2026-12-23, so'zma-so'z):** "Yuqoridagi savolingga javob, menimcha, .* deb yozilganda hech qanday do‘kon chiqmasligi kerak. Chunki Regex bu belgilarni istalgan matnga mos keladi deb tushunadi. Shuning uchun foydalanuvchi yozgan narsani oddiy matn sifatida qabul qilishimiz kerak."
- **Holat:** understood

## 2026-12-23 — Tugash vaqti chegaraga kirmaydi (`endsAt`)
- **Faza / stage:** 4 (Build), Stage 2
- **Qaror / vaziyat:** `endsAt` oxirgi kunning 23:59 emas, keyingi kunning 00:00 vaqti (Toshkent). Qoida: `startsAt ≤ hozir < endsAt`. Bazada vaqt UTC da, Toshkent esa doim UTC+5.
- **Nega:** 23:59 yozilsa, oxirgi daqiqada aksiya yo'qolib qoladi. Server UTC da ishlaydi, shuning uchun "bugun" Toshkent bo'yicha alohida hisoblanadi.
- **Muqobil:** 23:59:59.999 yozish yoki sana kutubxonasi (yozgi vaqt bor davlatlarda foydali).
- **Tekshiruv savoli:** 27-dekabr oxirigacha amal qiladigan aksiyaning `endsAt` qiymati UTC da nechta bo'ladi?
- **Holat:** needs review

## 2026-12-23 — Qayta ishga tushsa ham nusxa yaratmaydigan seed (idempotent)
- **Faza / stage:** 4 (Build), Stage 2
- **Qaror / vaziyat:** Demo aksiyalarga oldindan yozilgan o'zgarmas `_id` berildi.
- **Nega:** Seed "bu yozuv bormi?" degan savolga javob topishi kerak. Sarlavhani admin o'zgartirishi mumkin, `_id` esa o'zgarmaydi.
- **Muqobil:** Alohida `seedKey` maydoni: ishlaydi, lekin faqat demo uchun ortiqcha maydon.
- **Tekshiruv savoli:** Aksiyani sarlavhasi bo'yicha qidirsak, admin sarlavhani tahrirlagandan keyingi seed nima qiladi?
- **Holat:** needs review

## 2026-12-23 — Oddiy GET forma: qidiruv holati URL'da
- **Faza / stage:** 4 (Build), Stage 2
- **Qaror / vaziyat:** Katalog filtrlari `method` siz oddiy forma bilan yuboriladi, natija `/uz/stores?q=nur&floor=1` manzilida turadi. JavaScript kerak emas.
- **Nega:** Havolani ulashish, "orqaga" tugmasi va til almashtirish o'zi ishlaydi. Jonli qidiruv keyin shuning ustiga qo'shiladi, buzilsa forma qoladi.
- **Muqobil:** Filtrlarni brauzer xotirasida saqlash: sahifa yangilansa yo'qoladi.
- **Tekshiruv savoli:** Nega qidiruv formasi GET, login formasi esa POST bo'ladi?
- **Holat:** needs review

## 2026-12-23 — XSS: foydalanuvchi matnini sahifaga chiqarish
- **Faza / stage:** 4 (Build), Stage 2
- **Qaror / vaziyat:** Shablonlarda `{{q}}` ishlatiladi, u `<script>` ni oddiy matnga aylantiradi. Test buni tekshiradi.
- **Nega:** Escape qilinmasa, yomon niyatli havola boshqa odamning brauzerida o'z kodini ishga tushiradi. `{{{ }}}` escape qilmaydi, biz uni faqat layout'dagi `body` uchun ishlatamiz.
- **Muqobil:** Kirishda "yomon" belgilarni o'chirish: ishonchsiz va oddiy matnni ham buzadi.
- **Tekshiruv savoli:** `{{q}}` o'rniga `{{{q}}}` yozsak nima bo'ladi?
- **Javob (2026-12-27, so'zma-so'z):** "Bu injection attack deyiladi to'g'ri eslasam, ya'ni input bo'limiga kod yuborish orqali buzishga urinish. Birinchisi oddiy qabul qilinsa kerak, ikkinchisi esa ekranga alert("salom") ni chiqarishi mumkin."
- **Holat:** understood (qo'shimcha: {{ }} belgilarni escape qiladi; xavf boshqa odamga yuborilgan havolada)

## 2026-12-23 — Debounce va AbortController: eski javob yangisini bosmasligi
- **Faza / stage:** 4 (Build), Stage 2
- **Qaror / vaziyat:** Jonli qidiruv yozish to'xtagach 300 ms kutadi, yangi harf yozilsa oldingi so'rovni bekor qiladi.
- **Nega:** Kutishsiz "sharf" uchun 5 ta so'rov ketadi. Javoblar esa yuborilgan tartibda kelishi shart emas: sekin kelgan eski javob yangi natijani bosib qo'yishi mumkin (race condition).
- **Muqobil:** Faqat tugma bosilganda qidirish: sodda, biz uni zaxira sifatida qoldirdik.
- **Tekshiruv savoli:** Debounce bor bo'lsa ham AbortController nega kerak?
- **Holat:** needs review

## 2026-12-23 — Rate limit va himoya ishlamay qolgandagi tanlov (fail open / fail closed)
- **Faza / stage:** 4 (Build), Stage 2
- **Qaror / vaziyat:** Bir IP dan daqiqasiga 60 ta qidiruv. Hisoblagich MongoDB'da, u ishlamasa server xotirasida sanaladi.
- **Nega:** Vercel bir nechta server nusxasini ishlatishi mumkin, shuning uchun sanoq umumiy joyda turadi. Himoya buzilganda "hammani o'tkazish" yoki "hammani to'xtatish" ni oldindan tanlash kerak: qidiruv uchun yumshoqrog'i, login uchun qattiqrog'i to'g'ri.
- **Muqobil:** Faqat xotirada sanash: har nusxa alohida sanaydi, cheklov zaiflashadi.
- **Tekshiruv savoli:** Login sahifasida hisoblagich ishlamay qolsa, nega qidiruvdagidek yo'l tutish xavfliroq?
- **Javob (2026-12-27, so'zma-so'z; savol: "login'da urinishlar cheklovi nega kerak?"):** "Parolimiz xeshlangan bo'lsa ham, inson tabiatiga hos narsa bor bu yerda. Hamma oson ehtimoliy parollarni qo'yishi mumkin, attack qilayotgan odam esa ana shu ehtimoliy parollarni kiritaverish orqali topib olishi mumkin." (to'g'ri; yuqoridagi fail open / fail closed savoli hali berilmagan)
- **Holat:** needs review

## 2026-12-23 — ReDoS: sekin regex bilan serverni to'xtatish
- **Faza / stage:** 4 (Build), Stage 2
- **Qaror / vaziyat:** Mustaqil review `/\/+$/` regex'i 14 000 ta `/` li manzilda ~0,5 soniya ishlashini topdi. Tuzatildi va test yozildi.
- **Nega:** Node bitta oqimda ishlaydi: bitta sekin regex paytida boshqa hamma so'rov kutadi. Regex har bir `/` dan boshlab qayta urinadi, shuning uchun vaqt uzunlikning kvadratiga o'sadi.
- **Muqobil:** Regex o'rniga oddiy sikl bilan oxiridan kesish.
- **Tekshiruv savoli:** Nega bu xatoni rate limit to'liq yopmaydi?
- **Holat:** needs review

## 2026-12-23 — Kartaning havolasi kartani o'rab turmaydi (stretched link)
- **Faza / stage:** 4 (Build), Stage 2
- **Qaror / vaziyat:** Avval butun karta bitta `<a>` ichida edi. Endi havola faqat do'kon nomida, CSS (`::after`) uni butun karta ustiga yoyadi.
- **Nega:** HTML'da havola ichiga boshqa havola yoki tugma qo'yib bo'lmaydi. Stage 3 da shu kartaga "Xaritada" tugmasi kerak, eski tuzilmada unga joy yo'q edi. Ekran o'quvchi ham endi faqat do'kon nomini o'qiydi.
- **Muqobil:** Butun kartani `<a>` ichida qoldirish: bitta amal bo'lsa oddiyroq.
- **Tekshiruv savoli:** Nega "Xaritada" tugmasini avvalgi karta ichiga shunchaki qo'shib bo'lmasdi?
- **Holat:** needs review

## 2026-12-23 — Rasmlar ko'payganda sahifa tezligini saqlash
- **Faza / stage:** 4 (Build), Stage 2
- **Qaror / vaziyat:** Rasmlar 640×480 WebP'ga siqildi (6–61 KB), `width`/`height` yozildi, pastdagilari `loading="lazy"`, bosh rasm esa `fetchpriority="high"`.
- **Nega:** O'lcham yozilsa brauzer joyni oldindan ajratadi va matn sakramaydi (CLS). `lazy` rasm faqat unga yaqinlashganda yuklanadi. Bosh rasm esa birinchi ko'rinadigan katta narsa (LCP), shuning uchun u navbatda oldinga chiqadi.
- **Muqobil:** Asl rasmni qo'yib, CSS bilan kichraytirish: ko'rinishi bir xil, lekin telefon megabaytlab ortiqcha yuklaydi.
- **Tekshiruv savoli:** Nega bosh sahifadagi katta rasmga `loading="lazy"` qo'ymadik?
- **Holat:** needs review

## 2026-12-23 — Tayyor 3D render va jonli 3D model
- **Faza / stage:** 4 (Build), Stage 2
- **Qaror / vaziyat:** Bino va do'konlar saytda aylantiriladigan model emas, oldindan tayyorlangan 3D rasm bo'ladi.
- **Nega:** Render oddiy rasm fayli: telefon uni darhol ko'rsatadi, JavaScript kerak emas. Jonli modelni esa telefonning o'zi har kadrda chizadi, kutubxona va model ham yuklanadi.
- **Muqobil:** three.js: foydalanuvchi modelni aylantira oladi. Mahsulotni har tomondan ko'rish muhim bo'lsa foydali.
- **Tekshiruv savoli:** Qanday sahifada jonli 3D model tayyor rasmdan afzal bo'lardi?
- **Holat:** needs review

## 2026-12-23 — 3D modelni sayt uchun yengillashtirish (draw call, Draco)
- **Faza / stage:** 4 (Stage 2)
- **Qaror / vaziyat:** Blender'da bino 23 ta obyektdan iborat, GLB'da esa bir xil materialli qismlar bitta mesh'ga birlashtirildi: 28 ta mesh. Fayl Draco bilan siqildi: 129 KB, taxminan 15 ming uchburchak, rasm (tekstura) yo'q.
- **Nega:** Brauzer har bir mesh va material juftini alohida buyruq bilan chizadi (draw call). Buyruq kam bo'lsa, telefon kamroq ishlaydi. Draco esa yuklab olinadigan hajmni kamaytiradi.
- **Muqobil:** Siqilmagan GLB: fayl kattaroq, lekin saytga Draco dekoderi kerak bo'lmaydi. Alohida obyektlar esa har biriga bosish yoki uni harakatlantirish kerak bo'lsa yaxshiroq.
- **Tekshiruv savoli:** Nega bir xil materialli 10 ta ustunni bitta mesh qilish telefonda tezroq ishlaydi?
- **Holat:** needs review

## 2026-12-23 — Animatsiya vositasini tanlash: CSS, GSAP yoki Three.js
- **Faza / stage:** 4 (Stage 2)
- **Qaror / vaziyat:** Hover va karusel o'lchamlari CSS transform bilan, paydo bo'lish GSAP bilan qilindi. Three.js hozircha hech bir sahifaga ulanmadi.
- **Nega:** `transform` va `opacity` sahifa joylashuvini qayta hisoblatmaydi, shuning uchun telefonda ham silliq. GSAP navbat bilan (stagger) chiqarishni osonlashtiradi. Three.js esa ancha og'ir, uni faqat 3D model ko'rinadigan joyda yuklash kerak.
- **Muqobil:** Tayyor karusel kutubxonasi (masalan Swiper): tezroq ulanadi, lekin brauzer o'zi qila oladigan ish uchun ortiqcha kod yuklanadi.
- **Tekshiruv savoli:** Nega kartochkani kattalashtirishda `width` emas, `scale` ishlatamiz?
- **Holat:** needs review

## 2026-12-23 — O'zi yuradigan kontent va pauza tugmasi
- **Faza / stage:** 4 (Stage 2)
- **Qaror / vaziyat:** Karusellar o'zi yuradi, lekin ko'rinadigan pauza tugmasi bor va `prefers-reduced-motion` yoqilgan bo'lsa umuman yurmaydi.
- **Nega:** Harakat ba'zi odamlarning boshini aylantiradi yoki o'qishga xalaqit beradi. WCAG 2.2.2 qoidasi 5 soniyadan uzoq o'zi yuradigan narsani to'xtatish imkonini talab qiladi.
- **Muqobil:** Faqat foydalanuvchi surganda yuradigan karusel: eng tinch variant, lekin sahifa kamroq jonli ko'rinadi.
- **Tekshiruv savoli:** Karusel qaysi holatlarda o'zi to'xtaydi va nega?
- **Holat:** needs review

## 2026-12-24 — Bazadagi ma'lumotni bir martalik skript bilan o'zgartirish
- **Faza / stage:** 4 (Stage 2)
- **Qaror / vaziyat:** Do'kon nomlari kodda emas, bazada turadi. Shuning uchun ularni `scripts/demo-brands.ts` almashtiradi: avval zaxira, keyin hammasi bitta tranzaksiyada.
- **Nega:** Tranzaksiya yarim yo'lda xato bo'lsa hammasini qaytaradi, ya'ni 5 ta do'kon yangi, 7 tasi eski bo'lib qolmaydi. Ikkinchi marta ishga tushirilsa hech narsa o'zgarmaydi (idempotent), shuning uchun qayta yurgizish xavfsiz.
- **Muqobil:** Atlas'da qo'lda tahrirlash: tezroq tuyuladi, lekin sinab bo'lmaydi va qidiruv maydonini (`searchText`) unutish oson.
- **Tekshiruv savoli:** Nega avval yangi kod deploy qilinadi, baza esa undan keyin yangilanadi?
- **Holat:** needs review

## 2026-12-24 — Canvas bilan animatsiya va `requestAnimationFrame`
- **Faza / stage:** 4 (Stage 2)
- **Qaror / vaziyat:** Qor bitta `<canvas>` ustida chiziladi. Uchqun bir marta chizilib, keyin faqat nusxalanadi. Tezlik kadrga emas, o'tgan vaqtga (soniyaga) bog'langan.
- **Nega:** `requestAnimationFrame` brauzer ekranni yangilashidan oldin chaqiriladi, yashirin tabda esa to'xtaydi. Vaqtga bog'langan tezlik 60 Hz va 120 Hz ekranda qorni bir xil tushiradi.
- **Muqobil:** Har bir uchqun uchun alohida HTML element va CSS animatsiya: yozish oson, lekin o'nlab qatlam telefonni qiynaydi.
- **Tekshiruv savoli:** Agar har kadrda qor 1 pikselga tushsa, 120 Hz telefonda nima bo'lardi?
- **Holat:** needs review

## 2026-12-24 — Shriftni qisqartirish (subset) va `unicode-range`
- **Faza / stage:** 4 (Stage 2)
- **Qaror / vaziyat:** Cormorant ikki faylga bo'lindi: lotin (16 KB) va kirill (11 KB). Faqat bitta qalinlik va kerakli harflar qoldi.
- **Nega:** `unicode-range` brauzerga har bir faylda qaysi harflar borligini aytadi. Sarlavhasida kirill harfi yo'q sahifa kirill faylini yuklamaydi.
- **Muqobil:** Google Fonts havolasi: ulash oson, lekin yana bitta serverga ulanish kerak va tashrif buyuruvchi manzili uchinchi tomonga boradi.
- **Tekshiruv savoli:** O'zbekcha sahifada kirill shrift fayli nega yuklanmaydi?
- **Holat:** needs review

## 2026-12-24 — Mini App "ready" signali va brauzer keshi
- **Faza / stage:** 4 (Stage 2)
- **Qaror / vaziyat:** Sahifa chizilishi bilan Telegram'ga `web_app_ready` yuboriladi; shrift, uslub va rasmlar brauzerda saqlanadi.
- **Nega:** Signal bo'lmasa Telegram kutish ekranini oxirgi rasm yuklanguncha yopmaydi. Kesh esa har kirishda shu fayllar haqida qayta so'ramaslik uchun.
- **Muqobil:** Telegram'ning tayyor skripti (27 KB, boshqa serverdan); u Stage 4 da kerak bo'ladi.
- **Tekshiruv savoli:** `main.css` bir yil saqlansa, yangi relizdagi o'zgarish foydalanuvchiga qanday yetib boradi?
- **Holat:** needs review

## 2026-12-24 — CDN keshi va `stale-while-revalidate`
- **Faza / stage:** 4 (Stage 2)
- **Qaror / vaziyat:** Xaridor sahifalari Vercel'ning yaqin serverida saqlanadi: 60 soniya yangi, yana 1 kun "eski, lekin darrov".
- **Nega:** Server AQShda. Kesh bo'lsa, so'rov okean ortiga bormaydi va uxlab qolgan serverni kutmaydi. `stale-while-revalidate` paytida tashrif buyuruvchi saqlangan sahifani darrov oladi, yangisi esa orqa fonda olinadi.
- **Muqobil:** Server va bazani Frankfurtga ko'chirish: har so'rov tezlashadi, lekin yangi klaster va ma'lumot ko'chirish kerak, uyg'onish kechikishi esa qoladi.
- **Tekshiruv savoli:** Nega qidiruv natijasi va xato sahifalari keshlanmaydi?
- **Javob (2026-12-24):** "asosiy sahifa hammada deyarli bir xil chiqadi, shuning uchun har safar bazadan olib o'tirish shartmas. qidiruvda esa har kim har xil narsa qidiradi, shunga keshlashdan foyda kamroq bo'ladi." To'g'ri. Qo'shimcha: xato sahifasi saqlansa, muammo tuzalgandan keyin ham ko'rinib qolardi.
- **Holat:** understood

## 2026-12-25 — Ekranga mos rasm: `<picture>` va `media`
- **Faza / stage:** 4 (Stage 2)
- **Qaror / vaziyat:** Aksiya rasmining ikki fayli bor: 640 px (telefon) va 1280 px gacha (keng ekran). Brauzer faqat bittasini yuklaydi.
- **Nega:** Kichik fayl katta kartada xira chiqadi, katta fayl esa telefonda internetni behuda sarflaydi.
- **Muqobil:** `srcset` bilan `sizes`: brauzer ekran zichligiga qarab o'zi tanlaydi, lekin tiniq ekranli telefon ham katta faylni olar edi.
- **Tekshiruv savoli:** Nega telefonga ham katta rasmni yubormaymiz?
- **Javob (2026-12-25):** "Chunki telefon ekrani kichkina, shunga katta hajmdagi rasmni yuklash shartmas. Kichikroq rasm ham yaxshi ko‘rinadi va sayt tezroq ochiladi." To'g'ri. Qo'shimcha: mobil internet trafigi ham tejaladi.
- **Holat:** understood

## 2026-12-25 — SVG xarita va `viewBox`
- **Faza / stage:** 4 (Stage 3)
- **Qaror / vaziyat:** Qavat rejasi 1000 × 1060 birlikda bir marta chizilgan. `viewBox` uni istalgan ekranga moslab kattalashtiradi yoki kichraytiradi.
- **Nega:** SVG rasm emas, shakllar ro'yxati: kattalashtirilganda xiralashmaydi va har bir do'kon alohida bosiladigan havola bo'la oladi.
- **Muqobil:** Oddiy rasm (PNG) ustiga ko'rinmas tugmalar: kattalashganda xira, do'kon ko'chsa rasmni qayta chizish kerak.
- **Tekshiruv savoli:** Do'kon boshqa joyga ko'chsa, nega chizmani o'zgartirish shart emas?
- **Holat:** needs review

## 2026-12-25 — Ma'lumotga qarab har xil kesh muddati
- **Faza / stage:** 4 (Stage 3)
- **Qaror / vaziyat:** Boshqa sahifalar 1 kungacha eski nusxani ko'rsatishi mumkin, xarita esa ko'pi bilan 1 daqiqa.
- **Nega:** Eski aksiya kichik noqulaylik, noto'g'ri joy esa xaridorni savdo markazining boshqa chetiga yuboradi.
- **Muqobil:** Xaritani umuman saqlamaslik: doim yangi, lekin har ochilish sekinroq.
- **Tekshiruv savoli:** Admin panel tayyor bo'lgach, nega xaritani ham uzoqroq saqlash mumkin bo'ladi?
- **Holat:** needs review

## 2026-12-25 — Yo'l chizig'i: tayyor burilish nuqtalari yoki yo'l qidirish algoritmi
- **Faza / stage:** 4 (Stage 3)
- **Qaror / vaziyat:** Do'kongacha yo'l 3-5 ta burilish nuqtasidan iborat chiziq (SVG `polyline`). Nuqtalar yo'laklar o'rtasidan o'tadi.
- **Nega:** Yo'laklar to'g'ri, shuning uchun oddiy qoida yetarli. Test har bir yo'l do'kon yoki xona ustidan o'tmasligini tekshiradi.
- **Muqobil:** Eng qisqa yo'lni qidiruvchi algoritm (masalan, A*): murakkab binolar uchun kerak, bu yerda ortiqcha kod.
- **Tekshiruv savoli:** 2-qavatda yo'l nega kirishdan emas, eskalatordan boshlanadi?
- **Holat:** needs review

## 2026-12-25 — Kerak bo'lganda yuklash (lazy loading)
- **Faza / stage:** 4 (Stage 3)
- **Qaror / vaziyat:** Bosh sahifadagi xarita foydalanuvchi unga yaqinlashgandagina xarita sahifasidan olinadi (`IntersectionObserver`).
- **Nega:** Birinchi ekran xaritani kutmaydi. Bosh sahifa 1 kungacha saqlansa ham, xarita yangi bo'lib qoladi.
- **Muqobil:** Xaritani bosh sahifaning ichiga yozish: soddaroq, lekin bosh sahifa bilan birga eskiradi.
- **Tekshiruv savoli:** Bosh sahifa kechagi nusxa bo'lsa ham, undagi xarita nega yangi bo'ladi?
- **Holat:** needs review

## 2026-12-25 — Tranzaksiya: o'zgarish va uning tarixi birga saqlanadi
- **Faza / stage:** 4 (Stage 4)
- **Qaror / vaziyat:** Admin telefonni o'zgartirsa, bazaga ikki yozuv tushadi: yangi telefon va "kim, qachon o'zgartirdi". Ikkalasi bitta tranzaksiyada.
- **Nega:** Oraliqda internet uzilsa, "telefon o'zgargan, lekin kim o'zgartirgani noma'lum" degan holat bo'lmaydi: yo ikkalasi saqlanadi, yo hech biri.
- **Muqobil:** Avval telefonni, keyin tarixni alohida yozish: soddaroq, lekin tarix yo'qolib qolishi mumkin.
- **Tekshiruv savoli:** Tarix yozuvi saqlanmasa, yangi telefon raqami bilan nima bo'ladi?
- **Javob (2026-12-27, so'zma-so'z):** "Chunki biz ikkala ishni ham bitta tranzaksiya ichida qilganmiz. Agar tarixni saqlashda xatolik bo'lsa, rollback bo'ladi va telefon raqami ham o'zgarmasdan eski holida qoladi. Sababi keyinchalik kim nimani o'zgartirganini bilishimiz kerak."
- **Holat:** understood

## 2026-12-25 — Parol o'rniga xesh (Argon2id)
- **Faza / stage:** 4 (Stage 4)
- **Qaror / vaziyat:** Bazada parol emas, uning xeshi turadi. Kirishda yozilgan parol yana xeshlanib solishtiriladi.
- **Nega:** Baza o'g'irlansa ham parol ko'rinmaydi. Argon2id ataylab sekin va ko'p xotira oladi, shuning uchun parolni taxmin qilib topish juda qimmat.
- **Muqobil:** SHA-256 kabi tez xesh: videokarta soniyasiga milliardlab variantni sinaydi.
- **Tekshiruv savoli:** Nega parolni unutgan adminga eski parolini aytib bera olmaymiz?
- **Javob (2026-12-27, so'zma-so'z):** "Chunki, biz foydalanuvchidan parol o'rnatish jarayonida uning parollarini biz ham ko'ra olmaymiz va ular xeshlanadi. Xeshlangandan keyin uni qaytarib o'z holiga dasturchini o'zi ham qaytarib qo'ya olmaydi, faqatgina yangisini o'rnatish jarayonida misol uchun node.js kabi da bcrypt.compare() qilib solishtirish imkoni bo'ladi, lekin parolni o'zi ko'rinmaydi."
- **Holat:** understood (aniqlik: solishtirish har kirishda bo'ladi; loyihada bcrypt emas, Argon2id)

## 2026-12-25 — CSRF: begona sayt sizning nomingizdan tugma bosishi
- **Faza / stage:** 4 (Stage 4)
- **Qaror / vaziyat:** Har bir admin formasida yashirin token bor va so'rov faqat o'z saytimizdan qabul qilinadi (`Origin`).
- **Nega:** Brauzer cookie'ni o'zi qo'shib yuboradi. Himoya bo'lmasa, siz kirib turganingizda begona sahifa yashirin forma bilan do'konni o'chirib yuborishi mumkin edi. U tokenni bilmaydi.
- **Muqobil:** Faqat `SameSite` cookie: yaxshi, lekin bitta himoya qatlami.
- **Tekshiruv savoli:** Begona sayt cookie'ni ishlata olsa ham, nega tokenni bila olmaydi?
- **Javob (2026-12-27, so'zma-so'z):** avval "bilmayman"; tushuntirishdan keyin: "Chunki cookie'ni brauzer o'zi qo'shib yuborishi mumkin, tokenni esa begona sayt bizning saytimizdan o'qib ololmaydi. Shunga qo'shimcha himoya sifatida token ham ishlatganmiz."
- **Holat:** understood (tushuntirishdan keyin)

## 2026-12-26 — Osilib qolgan baza va kechikkan xato
- **Faza / stage:** 4 (Stage 5)
- **Qaror / vaziyat:** Botni bloklagan odamning yozuvini o'chirish 8 soniyadan oshsa, kutishni to'xtatamiz va Telegram'dan xabarni qayta yuborishni so'raymiz.
- **Nega:** 10 soniyadan keyin javob allaqachon ketgan bo'ladi. Undan keyin chiqqan xatoni ushlaydigan kod qolmaydi, Node esa bunday xatoda serverni to'xtatadi.
- **Muqobil:** Cheksiz kutish: o'chirish yo'qolib qolishi mumkin.
- **Tekshiruv savoli:** Baza "o'chiq" bo'lishi bilan "osilib qolishi" orasida qanday farq bor?
- **Holat:** needs review

## 2026-12-26 — Eng qisqa yo'l: Dijkstra va barcha tartiblarni sinash
- **Faza / stage:** 4 (Shopping Journey)
- **Qaror / vaziyat:** Yo'laklar nuqtalar to'riga aylantirildi. Ikki nuqta orasidagi yo'lni Dijkstra algoritmi topadi: har safar hali tugallanmagan eng yaqin nuqtadan davom etadi. Do'konlar tartibini esa hamma variantni solishtirib tanlaymiz.
- **Nega:** 8 ta do'kon uchun bu aniq javobni bir necha millisekundda beradi. Bir xil savol qayta chiqsa, tayyor javob ishlatiladi (memoization), shuning uchun 47 ms o'rniga taxminan 7 ms ketadi.
- **Muqobil:** Har safar eng yaqin do'konga borish: sodda, lekin umumiy yo'l uzunroq chiqishi mumkin. Do'konlar 15-20 ta bo'lsa, taxminiy usul kerak bo'lardi.
- **Tekshiruv savoli:** Nega har safar eng yaqin do'konni tanlash umumiy yo'lni uzaytirib yuborishi mumkin?
- **Javob (2026-12-27, so'zma-so'z; metrlari berilgan misol bo'yicha):** "Chunki boshida Gucciga 10 metr yurib borib, keyin Safiaga borish uchun yana o'sha 10 metrni orqaga qaytib yurganmiz. Shunga 20 metr ortiqcha yo'l bosib qo'yyapmiz."
- **Holat:** understood (misol bilan)

## 2026-12-26 — Holatni bazada emas, manzilda saqlash
- **Faza / stage:** 4 (Shopping Journey)
- **Qaror / vaziyat:** Tanlangan va borilgan do'konlar manzilda turadi: `?stores=gucci,lego&done=gucci`.
- **Nega:** Bazani o'zgartirish shart emas, shaxsiy ma'lumot yig'ilmaydi, til almashsa ham sayohat saqlanadi, har qadamni test qilish oson.
- **Muqobil:** Bazada sayohat yozuvi: bir nechta qurilmada davom ettirish kerak bo'lganda yaxshiroq.
- **Tekshiruv savoli:** Manzilga yozib bo'lmaydigan ma'lumotga misol keltiring. Nega?
- **Holat:** needs review
