# 01 — Buyurtmachi materiallarini tahlil qilish

**Sana:** 2026-12-20 · **Faza:** 1 (Brainstorm)
**Manbalar:** `projects/mall-portal/inputs/transcripts/01–03`, `projects/mall-portal/inputs/tz/TZ_UZ_RU.md`

## Buyurtmachi nima istaydi (o'z so'zlarimiz bilan)

Toshkentdagi yirik savdo markazi o'zining **raqamli vitrinasi va navigatsiyasini** istaydi:

1. **Xaridor** saytga kirib, kerakli do'konni tez topadi: kategoriya (erkaklar, ayollar, bolalar kiyimi,
   oyoq kiyim, kosmetika...) yoki nom bo'yicha qidiradi va **qavatlar xaritasida** do'kon qayerdaligini
   (qizil nuqta / rang bilan) ko'radi.
2. Har bir **do'kon kartochkasida**: nomi, qavati, nima sotadi, rasmlari, ish vaqti, telefon, Telegram.
   Xaridor do'kon bilan to'g'ridan-to'g'ri bog'lana oladi.
3. Alohida **aksiyalar bo'limi**: qaysi do'konda / savdo markazining o'zida qanday chegirma, qachongacha.
4. **Ijarachi (do'kon)** o'z ma'lumotlari, mahsulot/narx va aksiyalarini o'zi yangilaydi (bot yoki kabinet),
   admin tasdiqlagandan keyin chiqadi.
5. **Ma'muriyat/marketing** kontentni boshqaradi va analitika ko'radi (qidiruvlar, kartochka ko'rishlar,
   aloqa bosishlari).
6. Ko'rinish: **zamonaviy, minimalistik, premium**, ko'zni chalg'itmaydigan; haqiqiy rasmlar va dron video.
   Telefon, planshet, kompyuterda yaxshi ishlashi shart.
7. Kelajakda: **marketplace** (onlayn xarid), QR navigatsiya, to'lovlar — lekin TZ bo'yicha MVP da shart emas.

Asosiy g'oya bir gapda: *"Xaridor kerakli do'konni 2–3 bosishda topsin, savdo markazi esa o'z darajasini ko'rsatsin."*

## Noaniq va qarama-qarshi joylar

| # | Nima | Ovozli xabarda | TZ da | Izoh |
|---|---|---|---|---|
| 1 | Marketplace | "kelajakda ... juda qulay bo'ladi", xaridor mahsulotni tanlaydi (gap qirqilgan) | MVP da to'liq marketplace shart emas, 3-bosqich | Hozircha "kelajak" deb o'qiymiz |
| 2 | Mahsulot katalogi | Do'kon mahsulot va narxini bot orqali joylaydi | 5-bo'lim: ijarachi narx/mahsulotni o'zgartiradi; 9-bo'lim: tovar katalogi **2-bosqich** | MVP ga kiradimi — noaniq |
| 3 | Telegram bot kim uchun | Asosan **do'konlar** uchun (mahsulot joylash) | MVP bot asosan **xaridorlar** uchun (qidiruv, aksiya, manzil) + ijarachi rejimi | Ikki xil auditoriya |
| 4 | Telegram Mini App | — | 4-bo'limda bor, 9-bo'limda 2-bosqich deb yozilgan | Qaysi bosqich? |
| 5 | "To'lov moslashgan bo'lishi kerak" | Transkripsiyada shunday | TZ da to'lov faqat 3-bosqich | Ehtimol "to'liq moslashgan" (adaptiv) noto'g'ri eshitilgan — **ASSUMPTION** |
| 6 | Tillar | "xalqaro standartlarga mos" | O'zbek (lotin + kirill qidiruv) va rus | Ingliz tili kerakmi? |
| 7 | Aksiyalar egasi | Savdo markazi tomonidan va do'konlar tomonidan | Har bir aksiya do'konga bog'langan | Savdo markazining umumiy aksiyasi qanday ko'rsatiladi? |
| 8 | Qavatlar va do'konlar soni | Berilmagan | III bo'limda ochiq savol | Demo uchun o'ylab topamiz |
| 9 | Rasmlar, dron video, brendbuk | "Haqiqiy, professional" | Buyurtmachi beradi | Bizda yo'q → demo kontent |
| 10 | Hajm va muddat | — | Jamoa uchun 8–13 hafta, juda ko'p modul | Bizda 1–2 hafta, bitta dasturchi → MVP ni qisqartirish kerak |

## Ochiq savollar
Buyurtmachi uchun savollar → `../OPEN_QUESTIONS.md` (#1–#10).
Dasturchi (Khusniddin) bilan muhokama keyingi brainstorm yozuvida davom etadi.
