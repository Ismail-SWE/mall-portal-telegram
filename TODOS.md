## Now
Phase 4 (Build), Stage 1 (0.1.0): step 1 is committed; database, models, demo seed and the Atlas transaction check are done and committed; the demo store page and 10 automated tests are committed.
GitHub Actions runs the tests on every push.
Live site works (https://mall-portal-telegram.vercel.app); release gate proven. Live webhook is set; next: phone test of the live bot, then Stage 1 wrap-up (backup, trust proxy, DEPLOY.md, v0.1.0). Independent security review before each risky feature goes live. Deadline: 2026-12-27 23:59 Tashkent.

## Open
- [ ] Stage 1: package.json, TypeScript strict, folders, npm scripts; src/app.ts and src/dev.ts; route order and 404/503 pages
- [ ] Stage 1: config/env.ts, .env.example, db.ts with reusable connection and 5 s timeout
- [ ] Stage 1: Atlas project, two databases, app-only user, network access decision
- [ ] Stage 1: Mongoose models and indexes, including the partial unique { floorId, zoneId }
- [ ] Stage 1: stable zone IDs and idempotent seed (2 floors x 7 zones, 12 stores, 5 categories)
- [ ] Stage 1: one demo store page read from Atlas, vercel.json includeFiles, check CSS and JS on the live URL
- [ ] Stage 1: Vitest + Supertest + MongoMemoryReplSet; tests for /health (200/503), route order and seed
- [ ] Stage 1: Atlas transaction test (change + journal in one transaction, forced failure leaves data unchanged)
- [ ] Stage 1: seed rules for live DB (no auto-seed, mongodump, restore test), separate dev and live DB users
- [ ] Stage 1: GitHub Actions test workflow and Vercel Deployment Checks, proven with a deliberately failing test and a commit-ID check (else manual promotion fallback)
- [ ] Stage 1: two bots, webhook with secret check, /start with web_app button, set-webhook script, review
- [ ] Stage 1: trust proxy check and first docs/DEPLOY.md with rollback limits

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
