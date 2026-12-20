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

