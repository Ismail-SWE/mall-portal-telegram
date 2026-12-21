# Deploy

> Faza 5. Boshqa odam shu fayl bo'yicha loyihani noldan ishga tushira olishi kerak.

- **Jonli havola:** https://mall-portal-telegram.vercel.app
- **Hosting:** Vercel Hobby (`iad1`), baza: MongoDB Atlas Free
- **Kerakli environment o'zgaruvchilar:** (`.env.example` ga qarang, haqiqiy qiymatlarni yozmang)

## Atlas tarmoq ruxsati (vaqtinchalik)

| Sozlama | Qiymat |
|---|---|
| IP Access List | `0.0.0.0/0` (hamma manzildan) |
| Qo'shilgan | 2026-12-22 (dasturchi) |
| Amal qilish muddati | 1 hafta, taxminan **2026-12-29** gacha (aniq vaqt Atlas → Network Access da) |

Muddat tugasa Atlas yozuvni o'zi o'chiradi va jonli sayt bazaga ulana olmaydi (`/health` 503). Loyiha 2026-12-27 dan keyin
ham ko'rsatilishi kerak bo'lsa, muddatdan oldin ruxsatni qayta qo'shish yoki muddatsiz qilish kerak.
Himoya choralari: `docs/ARCHITECTURE.md` 9.1.

## Release gate (tekshirilgan 2026-12-22)

`main` ga push → GitHub Actions `test` → faqat u yashil bo'lsa Vercel yangi versiyani asosiy domenga ulaydi
(Settings → Deployment Checks → GitHub → `test`, muhit: Production). Deploy'dan keyin `/health` dagi `commit` ni
oxirgi commit bilan solishtiring. Test yiqilsa sayt eski versiyada qoladi; tuzating yoki `git revert` qiling.

## Qadamlar
1.
