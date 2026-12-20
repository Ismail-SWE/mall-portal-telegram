# 04 — Qidiruvni normallashtirish va audit log

**Sana:** 2026-12-20 · **Faza:** 1 (Brainstorm)
**Manba:** dasturchining [03-aniqlashtirishlar.md](03-aniqlashtirishlar.md) dagi ikki qaror bo'yicha javoblari.

## 1. Audit log — P0 ga olindi

> "Audit logni P0 ga olamiz. Hozircha oddiy versiyasini qilamiz. Admin kimligi, qanday o'zgarish qilgani va o'zgarish vaqtini saqlash yetarli. Murakkab audit funksiyalarini keyingi versiyaga qoldiramiz."

- MVP da: kim (admin), nima qildi (qaysi yozuv, qo'shish / tahrir / o'chirish), qachon. Admin panelda ro'yxat.
- Keyinga: eski/yangi qiymat taqqoslash, filtr va qidiruv, eksport, o'zgarishni qaytarish.
- Sabab: TZ audit logni admin panelning qabul mezoni qilgan; oddiy shakli arzon. Avvalgi P1 qarori (02) o'zgardi.

## 2. Qidiruv: yozuvdan mustaqil (search normalisation)

> "...Qidiruv tizimi hozirgi o'zbek lotin alifbosida, kirill yozuvida hamda turk alifbosiga o'xshash belgilar (ş, ç, ğ, ö, õ) ishlatilgan yozuv variantlarida ham ishlashini istayman. Masalan, foydalanuvchi sharf yoki şarf, do'kon, dokon yoki дўкон deb yozganida ham bir xil qidiruv natijasini olishi kerak... Xuddi Search Normalisation kabi bo'lsin, ya'ni qidiruv matnini yagona shaklga keltirish."

**Bu 03 dagi talqinni to'g'rilaydi:** "eski/yangi alifbo" faqat kirill va lotin emas edi; turk-uslubidagi harflar ham kiradi.

### Talab (nima, qanday emas)
Qidiruv matni va saqlangan nomlar (do'kon, kategoriya) **bir xil yagona shaklga** keltiriladi, shundan keyin solishtiriladi.

### Qoidalar jadvali (ASSUMPTION, Research'da tekshiriladi)

| Variant | Misol | Yagona shaklda |
|---|---|---|
| Lotin, apostrofli | do'kon, do‘kon, doʻkon, do`kon, do’kon | bir xil (apostrof turlari tenglashadi) |
| Lotin, apostrofsiz | dokon | do'kon bilan mos kelishi kerak |
| Kirill (o'zbek) | дўкон, шарф, қуйи | lotinga o'giriladi: ў→o', ғ→g', қ→q, ҳ→h, ш→sh, ч→ch |
| Turk-uslubi | şarf, çiroyli, ğ, ö, õ | ş→sh, ç→ch, ğ→g', ö/õ→o' |
| Registr | DO'KON, Do'kon | kichik harf |
| Rus | обувь | rus tilida qidiruv ham ishlaydi (alohida, o'zbek qoidalaridan mustaqil) |

### Ochiq nuqtalar
- **ö, õ** harflari bir necha tovushga mos kelishi mumkin (o yoki o'): ASSUMPTION o' deb olindi; o va o' bir xil hisoblanadi (qidiruvda topilish muhimroq).
- Kirill-rus so'zlar (masalan "обувь") lotinga o'girilishi shartmi? ASSUMPTION: yo'q, rus nomlari rus tilida qidiriladi.
- Bu qoidalar **test ro'yxati** sifatida yoziladi (Build'da test): do'kon / dokon / дўкон, sharf / şarf, shoes / ...
- Qanday amalga oshirish (bazada yoki ilovada) — Research va Planning'da hal qilinadi, bu yerda tanlanmaydi.

## 3. Tasdiq va tartiblash (keyingi javob)

> "Ha, ushbu taxminlarni tasdiqlayman. ş = sh, ç = ch, ğ = g‘, ö = õ = o‘ sifatida hisoblanishi mumkin. Apostrof bilan yoki apostrofsiz yozilgan so‘zlar ham topilishi kerak. Lekin aynan mos keladigan natijalar birinchi, normalizatsiya orqali topilgan natijalar esa keyinroq chiqsin. Shu orqali ortiqcha natijalar foydalanuvchiga xalaqit bermaydi. Amalga oshirish usulini Research fazasida o‘rganamiz."

- Yuqoridagi qoidalar jadvalidagi harf moslashuvi **tasdiqlandi** (endi ASSUMPTION emas); rus nomlarini lotinga o'girish masalasi ochiq qoladi.
- Yangi talab: natijalar **tartibi**. 1) aynan mos, 2) normallashtirish orqali topilgan.
- Test misoli: "dokon" yozilganda nomida aynan "dokon" bor do'kon "do'kon" bor do'kondan oldin turadi.
- Amalga oshirish usuli: Research.

