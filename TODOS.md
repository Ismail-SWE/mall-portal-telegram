## Now
Phase 4 (Build), Stage 2: features are done; the new design is ready on all pages, with our own 3D pictures of the building and the 12 stores, locally only. A 3D model of the building for Three.js is ready outside the repo (~/Desktop/mohir-mall-3d), not on the site. Home and catalogue have a sample of movement (GSAP entrances, hover, carousels with one pause button).
Next: the developer reviews the pages and decides about release 0.2.0; release target 24 December 12:00. Deadline: 2026-12-27 23:59 Tashkent.
Before 2026-12-29: renew the temporary Atlas network access. At the 0.2.0 release: backup, seed, reindex and update the pictures of the live database (docs/DEPLOY.md).

## Open
- [ ] After the live pictures are updated: delete public/img/demo/
- [ ] Stage 2: release 0.2.0 (VERSION, CHANGELOG, README screenshots, tag) after the developer approves
- [ ] Stage 2: on the live link and a real phone: 360 px pages, store page within 3 taps from home
- [ ] Add the banner video when the file is ready (MALL_VIDEO in pageController.ts), then measure again
- [ ] Decide with the developer whether and where the 3D building model goes on the site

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
- [x] Stage 2: normalize.ts with tests first, npm run search:reindex (0.2.0)
- [x] Stage 2: searchService with category and floor filters, three rank tiers, exact spelling first, no repeats (0.2.0)
- [x] Stage 2: tashkentTime.ts and promotionService.activeFilter() with boundary tests (0.2.0)
- [x] Stage 2: demo mall details and 6 demo promotions in the seed (0.2.0)
- [x] Stage 2: home, catalogue with URL filters, store, promotions and about pages in Uzbek and Russian (0.2.0)
- [x] Stage 2: language switch keeps the page and filters; mobile-first CSS, title, description, hreflang (0.2.0)
- [x] Stage 2: one-tap phone and Telegram links, empty state with a clear-filters link (0.2.0)
- [x] Stage 2: live search with the same results as the plain form, 60 searches a minute per address (0.2.0)
- [x] Stage 2: independent security review of the public pages and /api/search, findings fixed (0.2.0)
