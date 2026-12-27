## Now
Phase 4 (Build): 1.7.0 (QR navigation and the button "I am here") is released on 2026-12-27 at the developer's word.
QR navigation and the coupons (1.6.0) stay off on the live site until QR_NAV, COUPONS and COUPON_SECRET are set on Vercel (docs/DEPLOY.md).
Next: try Telegram's own scanner, then switch both on; after that 1.8.0 (Smart Search).

## Open
- [ ] Stage 6: try the rollback on Vercel after the next release and write the result into docs/DEPLOY.md
- [ ] Delete public/img/photos/promo-lego*.webp (the LEGO promotion is hidden since 0.3.0)
- [ ] Later: picture upload for the admin (Vercel Blob)
- [ ] 0.2.6: open the bot on a real phone and check how fast it starts
- [ ] After the winter: set SNOW to false in src/app.ts
- [ ] 0.2.2: check in Telegram on a real phone that the banner moves by itself, with Low Power Mode on and off
- [ ] After the live pictures are updated: delete public/img/demo/ and the old storefronts in public/img/3d/ (keep mall.webp)
- [ ] Decide with the developer whether and where the 3D building model goes on the site
- [ ] 1.3.0: STATS=on is live (seen 2026-12-26 22:17); compare 20 bot messages with the count
- [ ] 1.6.0: before coupons are announced: a phone as the camera of the cashier panel, on the live site (needs no tunnel)
- [ ] 1.6.0: switch the coupons on: COUPON_SECRET and COUPONS on Vercel, scripts/set-webhook.ts (docs/DEPLOY.md)
- [ ] Smart Search 2.0 (branch feature/smart-search, ready): push, look on a phone, merge after 1.7.0, release as 1.8.0 with SMART_SEARCH=on
- [ ] Later: Telegram details on the Analytics page
- [ ] 1.7.0: before QR_NAV is switched on: Telegram's own scanner on an iPhone and an Android phone
- [ ] 1.7.0: switch QR navigation on, check /admin/qr on the live site, only then print the signs (docs/DEPLOY.md)

## Phases
- [ ] 4. Build: stage by stage, VERSION + CHANGELOG + git tag per stage
- [ ] 5. Ship: live URL, docs/DEPLOY.md with rollback steps
- [ ] 6. Reflect: PORTFOLIO.md, ai-log/PROGRESS.md

## Done
- [x] QR navigation and the button "I am here" (1.7.0)
- [x] Promotion analytics and coupon marks (1.6.0)
- [x] Digital coupons: Telegram, cashier panel, admin (1.6.0)
- [x] Stage 6: demo video of 60 seconds, in the developer's own voice (1.4.0)
- [x] Stage 6: the developer checked the site and the bot on a real phone, everything is in place (1.4.0)
- [x] The Atlas network access no longer expires (1.4.0)
- [x] Heat map of the stores on the Analytics page (1.4.0)
- [x] Stage 6: PORTFOLIO.md in the developer's own words (1.3.0)
- [x] Two questions, "For you" and the Analytics page of the admin (1.3.0)
- [x] Warmer buttons in the bot (1.0.2)
- [x] Shopping Journey: try the bot search (reply) on a real phone (1.0.1)
- [x] The whole promotion card can be pressed (1.0.1)
- [x] Stage 6: final check of 0.6.0 with Shopping Journey, first full release (1.0.0)
- [x] The home page links to Shopping Journey beside its map (0.6.1)
- [x] Shopping Journey: one way through several stores, on the site and in the bot (0.6.0)
- [x] Stage 6: the word "do'kon" finds the stores on the site and in the bot (0.5.1)
- [x] Stage 6: 15 acceptance rows, 24 of 24 stores on the map, speed and rate limits checked on the live site (0.5.1)
- [x] Stage 3 and 5: the Mini App, the find button, the map with pinch and the Back button work on a real phone (0.5.0)
- [x] Stage 5: the Main Mini App address is set in @BotFather (0.5.0)
- [x] Stage 5: 0.5.0 released and tagged, webhook updated with scripts/set-webhook.ts, buttons tried on the live bot (0.5.0)
- [x] Stage 5: a phone changed in the live panel shows on the site, in the bot and in the Mini App (0.5.0)
- [x] Stage 4: live login works, a changed phone shows at once on the site and in the history (0.4.0)
- [x] Stage 5: bot with menu, search, categories, store message, language and /delete, tried by the developer with the development bot (0.5.0)
- [x] Stage 5: Mini App bars, Back button, help pages, sitemap, security headers of the shopper pages (0.5.0)
- [x] The robot appears on the home page after a little scrolling (0.5.0)
- [x] Stage 4: admin panel with login, content, history and its own design (0.4.0)
- [x] The first screen of the home page ends after the categories (0.3.4)
- [x] The map frame ends above the bottom of the screen (0.3.3)
- [x] The card on a phone shows the whole picture (0.3.2)
- [x] The whole floor fits on a phone screen (0.3.1)
- [x] Stage 3: floor map with the way to stores and rooms, two entrances, card on phones, the map on the home page (0.3.0)
- [x] Helper robot with the Telegram bot first (0.3.0)
- [x] LEGO promotion hidden in the live database after a checked backup (0.3.0)
- [x] Home carousel opens with BlackBerry, Starbucks, Gucci (0.2.9)
- [x] Wider pages on large screens, four more promotions, sharper promotion photos (0.2.8)
- [x] Home title without the winter hat (0.2.7)
- [x] Pages kept by Vercel near the visitor, styles inside the page (0.2.6)
- [x] 24 demo stores and 14 zones on each floor, close-up pictures, new home title, hat, frost, faster start in Telegram (0.2.5)
- [x] Brand names, new store pictures, sweets category, snow, serif headings, logo and header menu (0.2.4)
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
- [x] Stage 2: carousels, entrances, hover effects and the banner video with one pause button (0.2.0)
- [x] Stage 2: release 0.2.0 (VERSION, CHANGELOG, README screenshots, tag) (0.2.0)
- [x] Bot button opens the home page; faster carousels; clearer categories; new phone and address (0.2.1)
- [x] The banner moves by itself also when the browser refuses the video (0.2.2)
- [x] The banner video also shows the inside of a mall (0.2.3)
