# Ochiq savollar va kutilayotgan qarorlar

> Loyiha to'xtab qolmasligi uchun AI ba'zan biror narsani **taxmin qiladi**. Bu taxminlar yo'qolmasligi kerak:
> har biri shu yerga yoziladi, kim hal qilishi kerakligi bilan — **buyurtmachi** (stakeholder) yoki **dasturchi** (siz).
> Qaror qabul qilingach: holat `hal qilindi`, javob yoziladi va qaror `decisions.md` ga ko'chiriladi.

| # | Savol | Kim hal qiladi | Hozircha nima taxmin qilindi | Nega muhim | Holat | Javob |
|---|---|---|---|---|---|---|
| 1 | Savdo markazida nechta qavat va nechta do'kon bor? | buyurtmachi | **ASSUMPTION:** demo uchun 2 qavat, 12 do'kon, 5 kategoriya (brainstorm/02) | Xarita va demo ma'lumot hajmi shunga bog'liq | ochiq | |
| 2 | Qavat rejalari (DWG/PDF) va ijarachilar ro'yxati bormi? | buyurtmachi | Yo'q; demo uchun o'ylab topilgan reja chiziladi | Interaktiv xaritaning asosi | ochiq | |
| 3 | Logotip, brendbuk, haqiqiy rasmlar va dron video bormi? | buyurtmachi | Yo'q; demo/ochiq litsenziyali rasmlar ishlatiladi | "Premium" ko'rinish shunga bog'liq | ochiq | |
| 4 | Ijarachi MVP da mahsulot va narx joylay oladimi, yoki faqat do'kon ma'lumoti va aksiya? | buyurtmachi | **ASSUMPTION:** MVP da yo'q; ma'lumotni admin kiritadi. Ijarachi kabineti P1, mahsulot katalogi P2 (brainstorm/02) | Ovozli xabar va TZ bir-biriga zid (brainstorm/01, #2) | ochiq | |
| 5 | Telegram bot birinchi navbatda kim uchun: xaridorlarmi yoki ijarachilarmi? | buyurtmachi | **ASSUMPTION:** MVP bot xaridorlar uchun; ijarachi rejimi P1 (brainstorm/02) | Bot funksiyalari va hajmi shunga bog'liq | ochiq | |
| 6 | "To'lov moslashgan bo'lishi kerak" — onlayn to'lovmi yoki "to'liq moslashgan (adaptiv)"mi? | buyurtmachi | **ASSUMPTION:** adaptiv dizayn nazarda tutilgan, to'lov MVP da yo'q | Noto'g'ri talqin qilsak, katta ish qo'shiladi | ochiq | |
| 7 | Qaysi tillar kerak: o'zbek (lotin/kirill), rus, ingliz? | buyurtmachi | **ASSUMPTION:** interfeys o'zbek (lotin) + rus; qidiruv kirill va lotinda (#11) | Kontent va qidiruv shunga bog'liq | ochiq | |
| 8 | Kontent va moderatsiya uchun kim mas'ul? | buyurtmachi | **ASSUMPTION:** MVP da bitta admin roli kontentni boshqaradi; moderatsiya P1 (→ #13) | Rollar va tasdiqlash oqimi | ochiq | |
| 9 | Byudjet chegarasi va ishga tushirish sanasi qanday? | buyurtmachi | Portfolio uchun bepul/arzon hosting, 1–2 hafta | Hosting va hajm tanlovi | ochiq | |
| 10 | Kelajakdagi onlayn sotuvda sotuvchi kim: savdo markazimi yoki har bir do'konmi? | buyurtmachi | MVP da onlayn sotuv yo'q | Marketplace arxitekturasi | ochiq | |
| 11 | O'zbek yozuvlarida qidiruv qanday ishlasin? | dasturchi | yagona shaklga keltirish (search normalisation): lotin, kirill va turk-uslubidagi harflar (ş, ç, ğ, ö, õ); harf moslashuvi #16 da tasdiqlandi | Qidiruv logikasi va testlar | hal qilindi | Lotin, kirill va ş ç ğ ö õ variantlari bir xil natija berishi kerak: sharf = şarf, do'kon = dokon = дўкон (brainstorm/04) |
| 12 | Savdo markazining o'zi o'tkazadigan umumiy aksiyalar bo'ladimi yoki faqat do'kon aksiyalari? | dasturchi | — | Aksiya ma'lumot modeli (do'konsiz aksiya) | hal qilindi | Ikkalasi: savdo markazi aksiyalari (masalan, Black Friday) va do'kon aksiyalari |
| 13 | Admin panelda bitta rol yetadimi yoki admin + moderator? | dasturchi | — | Rollar va huquqlarni tekshirish | hal qilindi | MVP da bitta Admin roli; moderator, ijarachi, analitik keyin qo'shiladi |
| 14 | Demo savdo markazining nomi qanday bo'ladi? | dasturchi | — | Dizayn, matnlar, bot nomi | hal qilindi | Mohir Mall |
| 15 | Audit log (o'zgarishlar jurnali) P1 da qoladimi yoki P0 ga o'tadimi? | dasturchi | — | TZ qabul mezoni | hal qilindi | P0 ga olindi, oddiy versiya: admin kimligi, o'zgarish, vaqt; murakkab funksiyalar keyinga (brainstorm/04) |
| 16 | ö va õ harflari qaysi o'zbek tovushiga mos: o yoki o'? Normallashtirishda o va o' bir xil hisoblansinmi? | dasturchi | — | Qidiruv aniqligi va testlar | hal qilindi | Tasdiqlandi: ş=sh, ç=ch, ğ=g', ö=õ=o'; apostrofli va apostrofsiz yozuv ikkalasi topiladi; aynan mos natijalar birinchi, normallashtirilganlar keyin (brainstorm/04) |
| 17 | Bot tanlangan tilni eslab qolishi uchun Telegram chat ID va til saqlansinmi? | dasturchi | **ASSUMPTION A12:** ha | Shaxsiy ma'lumot taxmini (A6) va bot qulayligi | hal qilindi | Ha: faqat chat ID, til va oxirgi faollik vaqti; 180 kun faol bo'lmasa avtomatik o'chadi; foydalanuvchi so'rasa (`/delete`) o'chiriladi; bloklansa o'chiriladi (2026-12-20) |
| 18 | F11 da qavatlarni admin to'liq boshqaradimi (yangi qavat, o'chirish), yoki qavat rejasi repodan kelib, admin faqat nom, zona yorlig'i va do'kon biriktirishni boshqaradimi? | dasturchi | **ASSUMPTION:** ikkinchisi | Birinchisi 1–2 kunga ko'p va XSS xavfi bor | hal qilindi | Ikkinchisi: hozircha 2 ta tayyor qavat; yangi qavat yaratish keyingi versiyaga qoldirildi (2026-12-20) |
| 19 | Bitta IP manzildan daqiqasiga 60 ta qidiruv yetarlimi? Savdo markazi Wi-Fi'ida yoki mobil operatorda ko'p xaridor bitta IP bilan chiqishi mumkin | dasturchi | **ASSUMPTION:** 60 ta (tasdiqlangan rejadagi son) | Kichik cheklov haqiqiy xaridorlarni to'xtatadi, kattasi himoyani zaiflashtiradi | hal qilindi | Hozircha 60 ta (2026-12-23) |
| 20 | Qidiruv kategoriya nomini ham topsinmi ("kiyim", "обувь")? | dasturchi | **ASSUMPTION:** ha, eng oxirgi daraja; alohida commit | Natijalar soni va xaridor kutgani | hal qilindi | Ha, qoladi (2026-12-23) |
| 21 | Bosh sahifa videosidagi savdo markazi kadrlari qayerdan olingan va ularni ochiq saytda ishlatish mumkinmi? Kadrlarda odamlar yuzi va haqiqiy brendlar (BOSS, PINKO, TWINSET, PESERICO) bor | dasturchi | Hozircha faqat lokalda, jonli saytga chiqarilmagan | Litsenziyasiz kadr mualliflik huquqini buzishi, haqiqiy brendlar esa "Mohir Mall"da shu do'konlar bordek ko'rsatishi mumkin | ochiq | |
