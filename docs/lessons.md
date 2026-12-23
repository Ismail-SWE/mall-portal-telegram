# Lessons

One line per mistake that was corrected or gotcha that was found, plus the rule
that prevents it next time. Newest first.

<!--
- YYYY-MM-DD — <what happened> → Rule: <what we do from now on>
  e.g. 2026-12-20 — Deploy failed because .env was missing on the server → Rule: every new env var goes into .env.example in the same commit.
-->

- 2026-12-24 — Bosh sahifa videosi Low Power Mode yoqilgan qurilmada boshlanmadi: WebKit ovozsiz videoni ham rad etadi, `hero.js` esa `play()` xatosini jimgina yutardi → Rule: brauzer rad etishi mumkin bo'lgan har bir so'rovning zaxira yo'li bo'ladi va rad etilgan holat testda majburlab tekshiriladi.
- 2026-12-24 — Bot tugmasi bosh sahifa tayyor bo'lgandan keyin ham 0.1.0 dagi vaqtinchalik Sarbon sahifasini ochardi, test esa eski manzilni "to'g'ri" deb tasdiqlardi; relizda bot faqat webhook bo'yicha tekshirilgan edi → Rule: har relizda botdagi har bir tugma qaysi sahifani ochishi ham tekshiriladi.
- 2026-12-23 — Bosh sahifa videosi dasturchining kompyuterida ko'rinmadi: Chrome uy internetini "3g" deb baholagan (kechikish 250 ms), kod esa 3g da videoni o'tkazib yuborardi; headless Chrome'da tarmoq "4g" bo'lgani uchun sinov buni ko'rsatmadi → Rule: tarmoq yoki qurilmaga bog'liq shart har ikki holatda (shart ishlaganda va ishlamaganda) va haqiqiy brauzerda sinaladi.
- 2026-12-23 — Mustaqil review topdi: `replace(/\/+$/, "")` minglab `/` dan iborat manzilda serverni ~0,5 soniya band qilardi (kvadratik regex) → Rule: tashrifchi matniga ishlatiladigan regex'da takrorlanuvchi qism (`+`, `*`) oxiriga `$` qo'yilsa, juda uzun matn bilan test yoziladi.
- 2026-12-23 — Baza ulangandan keyin uzilsa 503 o'rniga 500 chiqardi: drayver xatosining nomi `MongoServerSelectionError`, biz faqat mongoose nomini kutgan edik → Rule: uzilish ikki holatda sinaladi: umuman ulanmagan va ulangandan keyin uzilgan.
- 2026-12-23 — Jonli qidiruvni brauzerda tekshirishda 0,9 soniya kutish yetmadi va natija "yangilanmadi" ko'rindi; aslida Atlas AQShda, lokal so'rov ~1 soniya oladi → Rule: tekshiruv aniq vaqtni emas, natijaning o'zini kutadi.
- 2026-12-22 — `.env.live` dagi `PUBLIC_BASE_URL` o'rniga terminal buyrug'ining bir qismi qo'yilib qolgan, `set-webhook` skripti "required" deb to'xtadi → Rule: `.env` fayllariga faqat qiymat yopishtiriladi va saqlangach skript yoki `/health` bilan tekshiriladi.
- 2026-12-22 — Vercel build `TS2688: Cannot find type definition file for 'node'` bilan yiqildi, lokalda va CI'da esa o'tgan edi. Sabab: TypeScript 7 da Vercel (`@vercel/node`) vaqtinchalik papkada bizning tsconfig'ni `extends` qiladigan yangi tsconfig yozadi va `types: ["node"]` o'sha papkadan qidiriladi → Rule: `tsconfig.json` da `typeRoots` yozilgan bo'ladi; `tests/unit/vercelBuild.test.ts` Vercel yo'lini takrorlaydi; CI yashil bo'lishi Vercel build o'tishini kafolatlamaydi, har safar deploy logi tekshiriladi.
- 2026-12-21 — Vitest ishga tushmadi: `package-lock.json` ga rolldown'ning platforma fayllari yozilmagan (npm xatosi, npm/cli#4828) → Rule: "Cannot find native binding" chiqsa `node_modules` va `package-lock.json` o'chirilib, `npm install` qayta qilinadi va testlar yana ishga tushiriladi.
- 2026-12-21 — Terminalda Node 18 faol edi va loyiha ishlamadi (mongoose Node 20.19+ talab qiladi, loyiha 24) → Rule: yangi terminalda avval `nvm use` (versiya `.nvmrc` faylida), `node -v` 24 bo'lishi kerak.
- 2026-12-21 — Atlas ulanmadi: `.env` dagi satr noto'g'ri yozilgan edi (o'zgaruvchi nomi `MONGODB_URI` bo'lishi shart, server manzili o'rnida `<cluster-host>` namunasi qolgan) → Rule: satr Atlas'dagi Connect → Drivers'dan nusxalanadi, `<...>` ko'rinishidagi hamma joy almashtiriladi, keyin server qayta yoqiladi va `/health` tekshiriladi.
- 2026-12-21 — Diagnostika skripti `new URL()` xatosida ulanish satrini parol bilan AI sessiyasi chiqishiga yozib yubordi (repoga tushmadi) → Rule: sirli qiymat bilan ishlaydigan kod xatolarni ushlaydi va faqat ha/yo'q natijani chiqaradi; chiqib ketgan parol almashtiriladi.
- 2026-12-20 — Claude ilovasi orqali yuborilgan promptlar `ai-log/raw/` ga avtomatik tushmadi (hook faqat terminalda ishlaydi) → Rule: bunday sessiyalarda promptlar `ai-log/sessions/` jurnaliga so'zma-so'z yoziladi; topshirishdan oldin raw va sessions solishtiriladi (`baho`).
- 2026-12-20 — Planning draft claimed tests "need no internet" (mongodb-memory-server downloads a MongoDB binary on first use) and planned a 60-second in-memory cache (wrong on Vercel, which can run several instances) → Rule: every claim about a tool or hosting limit is checked in its official docs before it goes into ARCHITECTURE.md, and an independent audit runs before Planning is approved.
- 2026-12-20 — Draft F5 test only checked that a zone had `is-selected`, and its expected values would have come from the code under test → Rule: expected values for tests are written by hand in a fixture, never taken from the function being tested.
