## Now
Phase 4 (Build): Stage 1 released as 0.1.0 (live site, database, bot, release gate, backup and restore test).
Next: Stage 2, the shopper portal and search (docs/STAGES.md). Deadline: 2026-12-27 23:59 Tashkent.
Before 2026-12-29: renew the temporary Atlas network access. Independent security review before each risky feature goes live.

## Open
- [ ] Stage 2: `lib/normalize.ts` (`simplify`, `normalize`) + **avval testlar** (ARCHITECTURE 10), keyin `npm run search:reindex`
- [ ] Stage 2: `searchService`: kategoriya va qavat filtri bilan; aynan mos birinchi, takrorsiz
- [ ] Stage 2: Tartib darajalari: to'liq nom aynan → nom/so'z boshi → ichida; har darajada aynan mos oldin. "Nur" so'rovida "Nur" "Nuron" dan oldin (test); 12 do'kon `search:reindex` dan keyin tekshiriladi
- [ ] Stage 2: `lib/tashkentTime.ts` va `promotionService.activeFilter()` + chegara testlari (ARCHITECTURE 3.6)
- [ ] Stage 2: Bosh sahifa (F1), katalog + filtrlar URL'da (F2), kartochka (F6), aksiyalar (F7, F8), Biz haqimizda
- [ ] Stage 2: Avval oddiy qidiruv formasi bilan to'liq ssenariy; keyin jonli qidiruv (`/api/search`, bir xil filtrlar, debounce, `AbortController`)
- [ ] Stage 2: Rate limit: `/api/search` (60/daq IP) va katalog qidiruvi
- [ ] Stage 2: `/api/search` jonli chiqishidan oldin qisqa mustaqil review (kirish tekshiruvi, rate limit, so'rov parametrlari)
- [ ] Stage 2: `i18n/uz.json`, `ru.json`; til almashtirgich shu sahifa va filtrlarni saqlaydi (F13)
- [ ] Stage 2: Mobil-birinchi CSS (360 px), `<title>`, meta description, `hreflang`
- [ ] Stage 2: Telefon `tel:` va Telegram havolalari bir bosishda; bo'sh natija holati va "filtrni tozalash"

## Phases
- [ ] 4. Build: stage by stage, VERSION + CHANGELOG + git tag per stage
- [ ] 5. Ship: live URL, docs/DEPLOY.md with rollback steps
- [ ] 6. Reflect: PORTFOLIO.md, ai-log/PROGRESS.md

## Done
- [x] Fork the template (0.0.0)
- [x] Choose a project: projects/mall-portal (Mohir Mall) (0.0.0)
- [x] 1. Brainstorm: docs/brainstorm/, docs/OPEN_QUESTIONS.md, docs/PRD.md v1 (0.0.0)
- [x] 2. Research: docs/RESEARCH.md (9 similar products, 51 sources), stack decision (0.0.0)
- [x] 3. Planning: PRD v0.3, ARCHITECTURE, STAGES, decisions, project README (0.0.0)
- [x] Stage 1: package.json, TypeScript strict, folders, npm scripts; src/app.ts and src/dev.ts; route order and 404/503 pages (0.1.0)
- [x] Stage 1: config/env.ts, .env.example, db.ts with reusable connection and 5 s timeout (0.1.0)
- [x] Stage 1: Atlas project, two databases, app-only user, network access decision (0.1.0)
- [x] Stage 1: Mongoose models and indexes, including the partial unique { floorId, zoneId } (0.1.0)
- [x] Stage 1: stable zone IDs and idempotent seed (2 floors x 7 zones, 12 stores, 5 categories) (0.1.0)
- [x] Stage 1: one demo store page read from Atlas, vercel.json includeFiles, check CSS and JS on the live URL (0.1.0)
- [x] Stage 1: Vitest + Supertest + MongoMemoryReplSet; tests for /health (200/503), route order and seed (0.1.0)
- [x] Stage 1: Atlas transaction test (change + journal in one transaction, forced failure leaves data unchanged) (0.1.0)
- [x] Stage 1: seed rules for live DB (no auto-seed, mongodump, restore test), separate dev and live DB users (0.1.0)
- [x] Stage 1: GitHub Actions test workflow and Vercel Deployment Checks, proven with a deliberately failing test and a commit-ID check (else manual promotion fallback) (0.1.0)
- [x] Stage 1: two bots, webhook with secret check, /start with web_app button, set-webhook script, review (0.1.0)
- [x] Stage 1: trust proxy check and first docs/DEPLOY.md with rollback limits (0.1.0)
