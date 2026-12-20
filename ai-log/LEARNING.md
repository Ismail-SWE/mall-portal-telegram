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
- **Holat:** needs review

## 2026-12-20 — Parolni xeshlash: Argon2id va bcrypt
- **Faza / stage:** 2 (Research)
- **Qaror / vaziyat:** OWASP bo'yicha admin paroli Argon2id bilan xeshlanadi; bcrypt eski tizimlar uchun va 72 baytdan uzun parolni kesib tashlaydi.
- **Nega:** Xesh sekin va xotira talab qiladigan bo'lsa, o'g'irlangan bazadan parollarni tanlab topish qimmatlashadi.
- **Muqobil:** bcrypt (work factor ≥10) — ko'p tutorial'larda, lekin OWASP endi birinchi tanlov sifatida ko'rsatmaydi.
- **Tekshiruv savoli:** Nega parolni shifrlash (encrypt) emas, xeshlash (hash) kerak?
- **Holat:** needs review
