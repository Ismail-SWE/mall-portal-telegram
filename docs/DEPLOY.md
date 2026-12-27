# Deploy

- **Jonli havola:** https://mall-portal-telegram.vercel.app
- **Hosting:** Vercel Hobby (`iad1`), baza: MongoDB Atlas Free (AWS US East, N. Virginia)
- **Bot:** [@MohirMall_bot](https://t.me/MohirMall_bot) (jonli), @MohirMall_dev_bot (sinov)

## Environment o'zgaruvchilari

| Nomi | Nima | Qayerda |
|---|---|---|
| `MONGODB_URI` | Atlas satri, host'dan keyin baza nomi bilan | Vercel, `.env.live` (`mohirmall`); `.env` (`mohirmall_dev`) |
| `BOT_TOKEN` | @BotFather tokeni | Vercel, `.env.live` (jonli bot); `.env` (sinov bot) |
| `BOT_WEBHOOK_SECRET` | 32+ tasodifiy belgi (`openssl rand -hex 32`) | Vercel, `.env.live` |
| `PUBLIC_BASE_URL` | Saytning `https://` manzili (admin formalari ham faqat shu manzildan qabul qilinadi) | Vercel, `.env.live`, `.env` |
| `JWT_SECRET`, `CSRF_SECRET` | Ikki xil tasodifiy matn (`openssl rand -hex 32`). Bo'lmasa `/admin` 503 beradi, sayt ishlayveradi | Vercel (jonli), `.env` (lokal, boshqa qiymatlar) |
| `STATS` | `on` bo'lsa tashriflar sanaladi (1.3.0 dan). Bo'sh yoki yo'q bo'lsa hech narsa yozilmaydi. O'zgartirgach Redeploy kerak | Vercel (Production), ixtiyoriy |
| `SMART_SEARCH` | `on`: imlo xatosi, sinonim va bosh sahifa takliflari ishlaydi; bo'sh: avvalgi qidiruv (1.8.0 dan). O'zgartirgach Redeploy kerak | Vercel, ixtiyoriy |
| `QR_NAV` | `on` bo'lsa QR Navigation ishlaydi (1.7.0 dan). Bo'sh yoki yo'q bo'lsa tugmalar va admin bo'limi ko'rinmaydi, devordagi kodlar oddiy xaritani ochadi. O'zgartirgach Redeploy kerak. Kodlarga `PUBLIC_BASE_URL` yoziladi | Vercel (Production), ixtiyoriy |
| `COUPONS` | `on`: kuponlar ishlaydi; `redeem`: yangisi berilmaydi, olinganlari ishlaydi; bo'sh: yopiq (1.5.0 dan). O'zgartirgach Redeploy kerak | Vercel, ixtiyoriy |
| `COUPON_SECRET` | 32+ tasodifiy belgi. Kupon berila boshlagach **o'zgartirilmaydi**: "bir kishiga bitta" izi shundan olinadi | Vercel (jonli), `.env` (boshqa qiymat) |
| `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD` | Birinchi admin, parol 12+ belgi. Faqat `seed:admin` skripti o'qiydi | `.env`, `.env.live`; Vercel'ga **kiritilmaydi** |

Haqiqiy qiymatlar faqat Vercel'da va Git'ga tushmaydigan `.env*` fayllarida. Namuna: `.env.example`.

## Noldan o'rnatish

1. Node.js 24 (`nvm use`), `npm install`, `npm test`.
2. Atlas: Free klaster, `mohirmall` va `mohirmall_dev` bazalari, har biriga alohida foydalanuvchi (faqat o'z bazasida `readWrite`), Network Access (pastda).
3. `.env` va `.env.live` ni yarating. Demo ma'lumot: `npm run seed` (dev); jonli bazaga faqat qo'lda va zaxiradan keyin:
   `npx tsx --env-file=.env.live scripts/seed.ts --live`.
   Qidiruv qoidalari o'zgargan relizdan keyin (birinchisi 0.2.0) xuddi shunday, zaxiradan keyin:
   `npx tsx --env-file=.env.live scripts/search-reindex.ts --live`.
   0.2.1 da telefon va manzil ham bir marta yangilanadi (qo'lda tahrirlanganiga tegmaydi):
   `npx tsx --env-file=.env.live scripts/demo-contacts.ts --live`.
   0.2.0 gacha to'ldirilgan bazada rasmlar ham bir marta yangilanadi (faqat eski `/img/demo/` rasmlarini almashtiradi):
   `npx tsx --env-file=.env.live scripts/demo-pictures.ts --live`. Tartib: zaxira, seed, reindex, push, rasmlar. Rasmlar deploy'dan keyin, chunki yangi rasm fayllari jonli saytga o'shanda chiqadi.
   Do'konlar brend nomlariga o'tgan relizdan (0.2.4) **keyin** (deploy tugab, yangi rasmlar jonli saytga chiqqach) bir marta:
   `npx tsx --env-file=.env.live scripts/demo-brands.ts --live`. Skript avval zaxira oladi va uni tekshiradi, zaxira chiqmasa hech narsani o'zgartirmaydi.
   Undan oldin yangi versiyaning `seed.ts` faylini ishga tushirmang: joylar band bo'lgani uchun u xato bilan to'xtaydi. Orqaga qaytarish: shu zaxirani tiklash (pastda).
   24 do'konli relizdan (0.2.5) **keyin** bir marta: `npx tsx --env-file=.env.live scripts/more-stores.ts --live`.
   U yangi zonalar va 12 do'konni qo'shadi. Avval zaxira oladi va tekshiradi, qayta ishga tushirilsa hech narsa ikki marta qo'shilmaydi.
   0.3.0 dan **keyin** bir marta: `npx tsx --env-file=.env.live scripts/hide-promotions.ts --live` (2026-12-25 da bajarildi). U LEGO aksiyasini yashiradi (o'chirmaydi), avval zaxira oladi va tekshiradi.
   Orqaga qaytarish: shu aksiyada `isActive` ni yana `true` qilish.
4. Vercel: GitHub repo'ni import qiling (Express preset), to'rtta o'zgaruvchini **Production** ga kiriting. Sozlamalar `vercel.json` da.
5. Release gate va webhook'ni sozlang (pastda). `/health` 200 va `db: ok` ekanini tekshiring.

## Birinchi admin va yangi parol

Lokal: `npm run seed:admin`. Jonli bazada (bir marta, avval zaxira):

```bash
npx tsx --env-file=.env.live scripts/backup.ts
npx tsx --env-file=.env.live scripts/seed-admin.ts --live
```

Mavjud adminga tegmaydi. Parol unutilsa yoki almashtirilsa: faylda yangi `ADMIN_SEED_PASSWORD` yozing va buyruq oxiriga
`--reset-password` qo'shing; hamma ochiq kirishlar tugaydi. Ish bitgach parolni fayldan o'chirib tashlash mumkin.
`JWT_SECRET` almashsa ham hamma qaytadan kiradi.

## Release gate (tekshirilgan 2026-12-22)

`main` ga push → GitHub Actions `test` → faqat u yashil bo'lsa Vercel yangi versiyani asosiy domenga ulaydi
(Settings → Deployment Checks → GitHub → `test`, muhit: Production). Deploy'dan keyin `/health` dagi `commit` ni
oxirgi commit bilan solishtiring. Test yiqilsa sayt eski versiyada qoladi; tuzating yoki `git revert` qiling.

Reliz tartibi: VERSION va CHANGELOG → testlar → push → jonli `/health` yangi versiyani ko'rsatadi → o'sha commitga `git tag -a vX.Y.Z` → `git push origin vX.Y.Z`.

## Kuponlarni yoqish (1.6.0 dan)

1. Vercel → Settings → Environment Variables (Production): `COUPON_SECRET` (`openssl rand -hex 32`, lokaldagidan boshqa) va alohida o'zgaruvchi qilib `COUPONS` = `on`. Keyin Deployments'da ko'k **Production** belgili qatorda Redeploy (eng yuqoridagi qator boshqa branchning Preview'i bo'lishi mumkin).
2. `npx tsx --env-file=.env.live scripts/set-webhook.ts`: botning buyruqlar ro'yxatiga `/coupons` qo'shiladi.
3. Admin panel: **Kassirlar** da kassir, **Aksiyalar** da bitta sinov aksiyasida kupon (soni 1-2 ta).
4. Telefonda `/cashier` ni ochib, sinov kuponini skanerlang. Shundan keyingina boshqa aksiyalarda yoqing.

`COUPONS` bo'sh ekan, `/cashier` va kupon sahifalari 404 qaytaradi, bazada kupon kolleksiyalari yaratilmaydi.

## QR navigatsiyani yoqish (1.7.0 dan)

1. Vercel → Settings → Environment Variables (Production): `QR_NAV` = `on`, keyin Redeploy.
2. `/admin/qr` da 8 ta kod ko'rinadi. Har birining ostidagi manzil jonli saytniki ekanini tekshiring.
3. Bitta kodni telefon kamerasi, saytdagi «QR kodni skanerlash» va Telegram ichida (iPhone va Android) sinang.
4. Shundan keyingina chop eting. Kodda sayt manzili turadi: domen o'zgarsa, belgilar qayta chop etiladi.

O'chirish: `QR_NAV` ni bo'shatib, Redeploy. Devordagi kodlar shunda ham oddiy xaritani ochadi. Lekin **1.6.0 yoki undan eski versiyaga qaytilsa, `/q/...` 404 beradi**.

## Telegram webhook

```bash
npx tsx --env-file=.env.live scripts/set-webhook.ts
```

`Last error: none` bo'lishi kerak. Manzil, sir, buyruqlar yoki bot qabul qiladigan xabar turlari o'zgarsa qayta ishga tushiring.
**0.5.0 deploy'idan keyin shart:** eski sozlamada Telegram tugma bosilganini botga yubormaydi va menyu ishlamaydi. Skript buyruqlar ro'yxatini va chatdagi menyu tugmasini ham yozadi.
Sinov botiga tegmaydi. Main Mini App manzilini @BotFather'da qo'lda kiriting: `/mybots` → bot → Bot Settings → Configure Mini App → `https://mall-portal-telegram.vercel.app/`.
 Sinov bot (`npm run bot:dev`) faqat `.env` tokeni bilan ishlaydi.

## Rollback

1. **Tez yo'l:** Vercel → Deployments → oldingi production deploy → **Instant Rollback**. Keyin yangi push avtomatik chiqmaydi: tuzatgach **Promote** bosing.
2. **Kod tarixida:** `git revert <commit>` va push; release gate'dan o'tib chiqadi.

**Chegaralari** ([Vercel Instant Rollback](https://vercel.com/docs/instant-rollback)): Hobby rejada faqat bevosita oldingi deploy'ga qaytadi.
Rollback baza ma'lumotini, environment o'zgaruvchilarini va webhook sozlamasini qaytarmaydi.

**1.6.0 dan 1.4.0 ga qaytish (kuponlar bilan).** Mahalliy bazada sinaldi, 2026-12-27: 1.4.0 kuponli bazada ishladi, hatto kuponli aksiya o'chirildi, 1.5.0 qaytgach oldin olingan kupon kassada o'tdi.
1. Avval `COUPONS=redeem` va Redeploy: ko'p hollarda shu yetadi, olingan kuponlar ishlayveradi.
2. Yetmasa Instant Rollback. Bu vaqtda kassir paneli va "Kuponlarim" ochilmaydi, yozuvlar esa bazada turadi. **1.4.0 dagi `/delete` kuponlarga tegmaydi**: shu paytda so'raganlar 1.6.0 qaytgach yana yozishi kerak.
3. Yangi versiya qaytgach, admin aksiyaning kupon muddatini yo'qotilgan kunlarga uzaytiradi: berilgan kuponlar ham uzayadi.
`COUPON_SECRET` hech qaysi qadamda o'zgarmaydi.

**Smart Search'ni o'chirish:** `SMART_SEARCH` ni olib tashlang va Redeploy. Baza o'zgarmagan, tiklash kerak emas.

1.3.0 dan 1.0.2 ga qaytilsa, `statDays` va `statReceipts` kolleksiyalari bazada qoladi va zarar qilmaydi (muddati tugab o'zi o'chadi).
0.5.0 dan 0.4.0 ga qaytilsa, botda faqat `/start` va chatdagi menyu tugmasi ishlaydi, eski xabarlardagi tugmalar javob bermaydi.

## Zaxira va tiklash

Kerak: `mongodump`, `mongorestore` (`brew install mongodb/brew/mongodb-database-tools`).

```bash
npx tsx --env-file=.env.live scripts/backup.ts
```

Skript manba bazani faqat o'qiydi, nusxani `backups/<vaqt>/` ga yozadi (Git'ga tushmaydi), uni vaqtinchalik lokal
serverga tiklab, har bir hujjat va indeksni solishtiradi. 2026-12-22 da jonli bazada tekshirildi: 8 kolleksiya bir xil.

**Haqiqiy tiklash** (ma'lumot buzilganda, ehtiyot bo'ling): `--drop` mavjud kolleksiyalarni nusxadagisi bilan almashtiradi,
shuning uchun avval hozirgi holatdan ham zaxira oling.

```bash
mongorestore --uri "<MONGODB_URI>" --drop --nsInclude "mohirmall.*" backups/<vaqt>
```

Bu buyruqni haqiqiy bazada hali hech kim ishlatmagan; sinovda faqat lokal vaqtinchalik server ishlatilgan.

## Atlas tarmoq ruxsati

| Sozlama | Qiymat |
|---|---|
| IP Access List | `0.0.0.0/0` (hamma manzildan) |
| Qo'shilgan | 2026-12-22 (dasturchi) |
| Amal qilish muddati | Muddatsiz (2026-12-27 da dasturchi o'zgartirdi; avval 2026-12-29 gacha edi) |

Bu yozuv o'chirilsa, jonli sayt bazaga ulana olmaydi (`/health` 503). Loyiha endi ko'rsatilmaydigan bo'lsa, yozuvni qo'lda o'chirish kerak. Himoya choralari: `docs/ARCHITECTURE.md` 9.1.
