# Admin panel: qisqa yo'riqnoma

Manzil: `https://mall-portal-telegram.vercel.app/admin` (0.4.0 dan boshlab). Telefonda ham ishlaydi.

## Kirish va chiqish

- Email va parol bilan kiring. Kirish 8 soat amal qiladi.
- Bitta email uchun 15 daqiqada 5 ta xato urinish mumkin. Keyin to'g'ri parol ham 15 daqiqagacha qabul qilinmaydi.
- **Chiqish** tugmasi hamma qurilmadagi kirishni tugatadi.
- Parolni hech kimga yubormang. Unutilsa, dasturchi yangisini o'rnatadi (`docs/DEPLOY.md`).

## Nima qayerda

| Bo'lim | Nima qilish mumkin |
|---|---|
| Bosh sahifa | Do'konlar, kategoriyalar, faol aksiyalar va bo'sh joylar soni; ikki qavatdagi joylar; oxirgi o'zgarishlar |
| Do'konlar | Qo'shish, tahrirlash, yashirish, o'chirish; xaritadagi bo'sh joyni tanlash |
| Kategoriyalar | Qo'shish, nomi va tartibini o'zgartirish, yashirish, o'chirish |
| Aksiyalar | Butun savdo markazi yoki bitta do'kon uchun; birinchi va oxirgi kuni bilan |
| Qavatlar | Qavat nomi va joylarning raqami (yangi qavatni dasturchi qo'shadi) |
| Sozlamalar | Manzil, ish vaqti, telefon, Telegram, "Biz haqimizda" matni |
| Tarix | Kim, nimani, qachon o'zgartirgani. Tahrirlab ham, o'chirib ham bo'lmaydi |

## Yangi do'kon qo'shish

1. **Do'konlar → Yangi do'kon**. Yoki bosh sahifada bo'sh joyni bosing: joyi tanlangan forma ochiladi.
2. Nomi va tavsifini ikki tilda yozing, kategoriya va xaritadagi joyni tanlang. Faqat bo'sh joylar ko'rinadi.
3. Telefonni istalgan ko'rinishda yozing (`90 123 45 67`), Telegram'ni `@nom` deb yozish yetarli.
4. Ish vaqti bo'sh qolsa, savdo markazining ish vaqti ko'rsatiladi.
5. Qidiruv so'zlariga xaridor yozishi mumkin bo'lgan so'zlarni kiriting (lotin va kirill), vergul bilan.
6. Rasmni tayyor ro'yxatdan tanlang va **Saqlash**ni bosing.

Do'kon manzili (`/uz/stores/nomi`) bir marta beriladi. Keyin nomi o'zgarsa ham eski havolalar ishlayveradi.

## Ro'yxatdan topish

Do'konlar va aksiyalar ro'yxatida nomini yozing (lotin yoki kirill), yoki kategoriya, qavat va holatni tanlang. Ustun sarlavhasini bossangiz, ro'yxat shu ustun bo'yicha saralanadi. Tahrirlagandan keyin filtrlar joyida qoladi.

Qatordagi tugmalar: qalam tahrirlaydi, ko'z saytda ko'rsatadi yoki yashiradi, savatcha o'chiradi (avval tasdiqlashni so'raydi).

## Yashirish yoki o'chirish?

**Yashirish** ortga qaytariladi, **o'chirish** esa yo'q. Odatda yashirish yetarli.

| Xabar | Sabab | Nima qilish kerak |
|---|---|---|
| "Bu do'konning aksiyalari bor" | Aksiyasi bor do'kon o'chirilmaydi | Aksiyalarini o'chiring yoki do'konni yashiring |
| "Do'konning joyi band" | Yashirilgan do'konning joyiga boshqasi qo'yilgan | Bo'sh joyni tanlab saqlang, keyin yoqing |
| "Bu kategoriyada (faol) do'konlar bor" | Do'konlar kategoriyasiz qolmasligi kerak | Do'konlarni boshqa kategoriyaga o'tkazing |

## Aksiya sanalari

Aksiya birinchi kuni 00:00 dan oxirgi kuni 23:59 gacha (Toshkent vaqti) ko'rinadi va o'zi yo'qoladi. Do'koni yashirilgan aksiya ko'rinmaydi.

## QR belgilar

**QR Navigation** bo'limida 8 ta nuqta turadi. **PNG** kodning o'zini yuklaydi. **PDF, chop etish** tayyor A4 varaqni ochadi: printer o'rniga "PDF sifatida saqlash"ni tanlasangiz, PDF bo'ladi.

- Belgini faqat unda yozilgan joyga yopishtiring, aks holda yo'l noto'g'ri joydan boshlanadi.
- Yopishtirgandan keyin telefon kamerasi bilan bir marta tekshiring.
- Sayt manzili o'zgarsa, hamma belgini qayta chop etish kerak.

## O'zgarish saytda ko'rinmasa

Sahifani yangilang. Yordam bermasa, shu yozuvni ochib yana bir marta **Saqlash**ni bosing: bu saytdagi eski nusxalarni qaytadan tozalaydi.
