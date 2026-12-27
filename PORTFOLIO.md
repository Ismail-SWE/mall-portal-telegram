# Portfolio: Mohir Mall

> Bu faylni **o'zingiz** yozasiz. AI faqat savol beradi va matnni silliqlashga yordam beradi.
> Ish beruvchi "nima qurdingiz?" emas, "**nimani o'rgandingiz va qanday fikrlaysiz?**" deb qiziqadi.

## 1. Bir jumlada
Mohir Mall savdo markazi mijozlari va rahbariyati uchun yaratilgan raqamli platforma. U xaridorlarning kerakli do'konni
izlashga sarflaydigan vaqtini qisqartiradi, qiziqishlariga mos tavsiyalar, aksiyalar va qulay harakatlanish marshrutlarini
taqdim etadi, rahbariyatga esa mijozlar ehtiyojlarini tahlil qilish va savdo markazini samarali boshqarish imkonini beradi.

## 2. Havolalar
- Jonli sayt: https://mall-portal-telegram.vercel.app/uz
- Telegram bot: https://t.me/MohirMall_bot
- Repo: https://github.com/Ismail-SWE/mall-portal-telegram
- Dizayn: [docs/design/README.md](docs/design/README.md)
- Demo video (60 soniya): https://youtu.be/tiI2n_Dwbv8 (asl fayl: [docs/demo/mohir-mall-demo-1.4.0.mp4](docs/demo/mohir-mall-demo-1.4.0.mp4))

## 3. Mening rolim va jarayon
Loyihada mening rolim g'oyalarni shakllantirish, texnik va dizayn bo'yicha qarorlar qabul qilish, ishlab chiqish jarayonini boshqarish hamda natijalarni tekshirishdan iborat bo'ldi.

Avval buyurtmachining talablarini tushunishga harakat qildim, boshqa savdo markazlarining saytlarini o'rgandim va o'z g'oyalarimni shakllantirdim. Keyin loyihani bosqichlarga ajratib, Claude Code yordamida amalga oshirdim. Har bir bosqichda kamchiliklarni aniqlab, ularni tuzatdim va yangi g'oyalar qo'shib bordim. Har bir relizdan oldin funksiyalarning ishlashi, dizayn, xavfsizlik, tezlik va telefon orqali foydalanish qulayligini tekshirib bordim. Shu tariqa oddiy g'oyadan ishlaydigan sayt, Telegram bot, Mini App va admin panelgacha yetib keldim.

Batafsil: [PRD](docs/PRD.md), [tadqiqot](docs/RESEARCH.md), [bosqichlar](docs/STAGES.md), [o'zgarishlar tarixi](CHANGELOG.md)

## 4. Texnik qarorlar
| Qaror | Nima tanladim | Nega | Muqobil |
|---|---|---|---|
| Stack | Express 5, TypeScript, Handlebars | Bu texnologiyalarni avval o'rganganman. Vaqt kam edi, React yoki Next.js'ni o'rganishga qo'shimcha vaqt sarflashni xohlamadim | Next.js + PostgreSQL; Express API + React |
| Ma'lumotlar bazasi | MongoDB Atlas (Mongoose) | MongoDB bilan oldin ham ishlaganman, PostgreSQL bo'yicha tajribam kam. Loyihamiz uchun MongoDB bemalol yetardi | PostgreSQL (Neon) |
| Hosting | Vercel (Hobby) | Bepul va GitHub bilan ishlash menga ancha qulay edi | Render: bepul bazasi 30 kunda o'chadi, server 15 daqiqada uxlaydi |

Batafsil: `docs/decisions.md`

## 5. Nimani o'rgandim (eng muhim bo'lim)
> `ai-log/LEARNING.md` dan eng muhim 3–5 tasini tanlang va o'z so'zlaringiz bilan yozing.

1. **Caching.** Bu loyihada kesh orqali sayt tezligini qanday oshirish mumkinligini o'rgandim. Bosh sahifadagi ma'lumotlar deyarli hamma uchun bir xil bo'lgani sababli ularni har safar bazadan olish shart emas ekan. Buni sayt va Telegram Mini App tezligini yaxshilashda qo'lladik: [`pageCache.ts`](src/middleware/pageCache.ts).
2. **Qidiruv xavfsizligi.** Qidiruvga kiritilgan maxsus belgilar qanday muammo keltirib chiqarishi mumkinligini o'rgandim. Masalan, `.*` yozilganda Regex uni istalgan matnga mos keladigan ifoda deb tushunadi va barcha do'konlar chiqib ketishi mumkin. Shuning uchun foydalanuvchi yozgan narsani oddiy matn sifatida qabul qilish kerak ekan: [`searchService.ts`](src/services/searchService.ts), [test](tests/integration/search.test.ts).
3. **Git branch va relizlar.** Oldin branch haqida eshitganman, nima uchun kerakligini ham bilardim, lekin amalda ishlatib ko'rmagandim. Bu loyihada alohida branch'larda bir nechta vazifani parallel bajarish, asosiy kodni buzmasdan yangi funksiyalarni sinash va kerak bo'lsa oldingi versiyaga qaytishni o'rgandim. Buni admin panel, Telegram bot, Shopping Journey va analitika qismlarini ishlab chiqishda qo'lladik: [relizlar](CHANGELOG.md).

## 6. AI bilan qanday ishladim
- Loyiha qanchaga tushdi: 7 kun (20–26-dekabr), Claude Pro obunasi; loyiha haftasida Claude Code haftalik limitning 57% ini ishlatgan (Settings > Usage, 2026-12-26 22:44). Aniq soat va token noma'lum (`ai-log/COSTS.md`)
- Promptlar soni: 248, o'rtacha baho: 4.2/5 (birinchi kun 4.6 → 26-dekabr 4.2) (`ai-log/PROGRESS.md`)
- Eng yaxshi promptlarim va nega: Menimcha, Shopping Journey va analitika bo'limini yaratish uchun bergan promptlarim eng yaxshi natija berdi. Shopping Journey uchun bir nechta do'kon orasida qulay marshrut tuzish, turli qavatlarni hisobga olish va mavjud xarita bilan bog'lashni batafsil tushuntirdim. Analitika uchun esa qanday ma'lumotlar yig'ilishi, admin panelda qanday ko'rsatilishi, foydalanuvchilarning qiziqishlariga mos tavsiyalar va maxfiylik masalalarini aniq belgiladim. Bu promptlar yaxshi natija berdi, chunki AI'ga faqat nima qilish kerakligini emas, qanday natija kutayotganimni va qaysi cheklovlarga amal qilish kerakligini ham tushuntirdim.
- AI xato qilgan joy va men uni qanday topdim: Bir holatda xarita barcha testlardan o'tgan edi, lekin uni telefonda ochib, o'zim foydalanib ko'rganimda ayrim joylari noqulay ekanini payqadim. Claude'ga muammolarni tushuntirib, telefon uchun qulayroq qilishni so'radim. Shundan keyin testlarning muvaffaqiyatli o'tishi foydalanuvchi uchun hamma narsa qulay ishlayapti degani emasligini va AI bajargan ishni o'zim ham tekshirishim kerakligini tushundim.

## 7. Qiyinchiliklar
Menga eng qiyin bo'lgan paytlardan biri admin panel localhost'da ishlagan bo'lsa ham, jonli saytda 503 xatosini bergani bo'ldi. Xatoni tekshirganimizda Vercel'dagi Production muhitiga `JWT_SECRET` va `CSRF_SECRET` kalitlari qo'shilmagan ekan. Kerakli maxfiy kalitlarni yaratib, Vercel sozlamalariga qo'shdim va qayta deploy qilganimdan keyin admin panelning kirish sahifasi ochildi.

## 8. Keyingi qadam
Keyingi loyihamda PostgreSQL bilan ishlashni va SQL bo'yicha bilimlarimni oshirishni xohlayman. Sababi, murakkabroq loyihalarda ma'lumotlar orasidagi bog'lanishlarni qanday tashkil qilishni amalda o'rganmoqchiman.
