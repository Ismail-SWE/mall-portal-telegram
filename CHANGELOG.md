# Changelog

Notable changes to this project. Newest first. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions: [SemVer](https://semver.org/).

<!--
Every release (end of a stage) gets one entry. The version in parentheses equals the VERSION file.

## YYYY-MM-DD — Short description (X.Y.Z)
Source: <who asked>, <date> (<their words or the reason>)

### Added
- One item per bullet; the first line stands alone.
### Changed
### Fixed
### Removed

Then: git tag -a vX.Y.Z -m "Short description" && git push --tags
-->

## 2026-12-27 — The title of the promotions on its own line (1.8.5)
Source: Khusniddin, 2026-12-27 ("teng bo'lib qolibdi, biroz pastroq degandim, keyingi satrdan yozganga o'xshab")

### Changed
- On a computer the title stands under the switch again, on its own line, with little space around it.

## 2026-12-27 — Less empty space above the promotions (1.8.4)
Source: Khusniddin, 2026-12-27 ("orasi juda katta ochiq, pasdagilarni tepaga biroz ko'tar, ekranimda ostki qismi sig'may qolyabdi")

### Changed
- On a computer the title of the promotions page stands in the row of the switch, so the first promotion begins 140 px higher.
- On a phone and on "My coupons" the space under the switch is smaller too.

## 2026-12-27 — Short instructions on the map and for coupons (1.8.3)
Source: Khusniddin, 2026-12-27 ("devordagi qrni skanerlaysiz degan yozuv chiqsin va kupon bo'limida telegramda qanday qilib kupon olish ketma ketligi yozilsin")

### Added
- On a computer, "I am here" also says that a phone can scan the QR code on the wall. On a phone the scan button stands there as before.
- The page "My coupons" lists the five steps of taking a coupon in Telegram, with the names of the buttons as the bot shows them.

## 2026-12-27 — The admin link at the top and a UZ | RU switch (1.8.2)
Source: Khusniddin, 2026-12-27 ("Admin panelini eng yuqoriga qo'yish kerak tillar oldiga, va tillarni ham chiroyli dizayn bilan toggle")

### Changed
- The link to the admin panel stands in the header of the home page, before the languages, not in the footer.
- The language is a UZ | RU switch: both languages are visible and the green half shows the current one.

## 2026-12-27 — A clearer sign on the button "I am here" (1.8.1)
Source: Khusniddin, 2026-12-27 ("yanada yaxshiroq dizayn qil, balki QR ga o'xshatib")

### Changed
- The button "I am here" on the map and in Shopping Journey has a QR code with a pin instead of a plain square.

## 2026-12-27 — Smart Search 2.0: finds a store in spite of spelling mistakes (1.8.0)
Source: Khusniddin, 2026-12-27 (brief for Smart Search 2.0; tried on localhost: "ishlayabdi tekshirdim")

### Added
- Smart Search, off until `SMART_SEARCH=on`: when the ordinary search finds nothing, spelling mistakes, endings and synonyms are taken into account, on the site and in the bot.
- "Balki siz … demoqchidirsiz?": a sure correction shows the stores at once, a doubtful one only asks.
- Several words together: "adidas krossovka", "sumka va tufli".
- The search field of the home page suggests stores and a category while the visitor is typing.
- An empty result offers the categories.
- Admin: how many searches were corrected or asked about and how often a suggestion was used. The text of a search is not saved.

## 2026-12-27 — QR navigation: "you are here" (1.7.0)
Source: Khusniddin, 2026-12-27 (brief for QR navigation; "Ha, bitta tugmaga birlashtir"; tried with a phone: "ishladi")

### Added
- QR navigation, off until `QR_NAV=on`: 8 places at the entrances, escalators and passages have a QR code, and a scan starts the way there. No GPS, no registration, no new collection.
- One button "I am here" on the map: the visitor taps the store or room beside them or scans a code, and the way to a store or room starts from that place.
- A code of the other floor first shows the way to the escalator or lift.
- Shopping Journey starts from the scanned place and works out the rest again, keeping the stores and the visits.
- The place has a red sign that beats like a heart; it stands still when animations are switched off.
- Admin: the codes to look at, download and print (`/admin/qr`).
- Codes that are not ours are refused and never opened.
### Changed
- The lists of stores and services under the map keep the chosen entrance or escalator.

## 2026-12-27 — Digital coupons and promotion analytics (1.6.0)
Source: Khusniddin, 2026-12-27 ("reliz qil"). 1.5.0 (the coupons) was a step on the branch and was not released on its own.

### Added
- Digital coupons, off until `COUPONS=on`: the admin switches them on for a promotion, a shopper gets one in Telegram without an account, and it works once.
- The QR code and its 4 digits change every 30 seconds, also without internet, so a screenshot does not work.
- A panel for cashiers (`/cashier`): scan or type the code, see the terms, confirm, undo within 10 minutes, history.
- Admin: the coupons of each promotion (stop, cancel, find by code) and the cashiers of each store.
- The Analytics page has an "Aksiyalar" tab: from the view to the till, the share of used coupons, by day, week and month, filters by store and category.
- "For you", the map and Shopping Journey show where a coupon can be had; a coupon can add its store to the journey.
### Changed
- The bot counts which promotions it showed and which were opened (only with `STATS=on`, never for who refused).
- `/delete` in the bot also cancels the active coupons, and asks first.

## 2026-12-27 — Heat map of the stores for the admin (1.4.0)
Source: Khusniddin, 2026-12-26 ("mana shuni ham loyihamizga kiritishni istayman")

### Added
- The Analytics page has a "Xarita" tab: the plan of each floor, its stores coloured from green to red by how often they were chosen (a way was drawn, or the store was in a started Shopping Journey).
- A press on a store shows its numbers beside the plan, on a phone under it.
- The page says when nothing was chosen yet, or when there are too few choices for the colours to mean much.

## 2026-12-26 — "For you" and the statistics for the admin (1.3.0)
Source: Khusniddin, 2026-12-26 ("Hozir chiqarish kerak"). 1.1.0 and 1.2.0 were steps on the branch and were not released on their own.

### Added
- Two short questions on the home page, and "For you": four stores, a promotion and a ready way that fit the answers. No registration; the answers stay in the browser.
- "My interests": the answers can be changed or deleted at any time.
- The admin panel has an Analytics page: visits, searches, the audience, every store and Shopping Journey, by channel and by days.
- Page views by the hour, day, week and month.
- Only sums are kept: no names, addresses, search texts or bot messages. Everybody can refuse, on the help page and under /help in the bot.
- Counting is off until `STATS=on` is set on the server.
- A small link to the admin panel in the footer of the home page.

## 2026-12-26 — Warmer buttons in the bot (1.0.2)
Source: Khusniddin, 2026-12-26 ("telegram botdagi tugmalarni biroz iliqroq holatga keltirish iloji bormi shunchaki tugma emas")

### Changed
- The buttons of the bot have small pictures, and the main step of a screen is green.
- The greeting and the menu text are friendlier, in both languages.

## 2026-12-26 — The whole promotion card can be pressed (1.0.1)
Source: Khusniddin, 2026-12-26 ("Pasdagi aksiyalar ustiga borganda ham qo'l ishlashi kerak")

### Changed
- A press anywhere on the promotion of a store opens the store; on the home page a promotion of the whole mall opens all promotions. The mouse becomes a hand over them.

## 2026-12-26 — First full release (1.0.0)
Source: docs/STAGES.md, Stage 6

Everything planned for the first version is done and checked on the live site; the proof for each requirement is in docs/PRD.md 9.2.

### Fixed
- Shopping Journey: screen readers no longer stop at nameless links inside the drawing. The list beside it does the same.

## 2026-12-26 — Shopping Journey from the home page (0.6.1)
Source: Khusniddin, 2026-12-26 ("asosiy ekranda ... bir necha do'konga yo'l yozuvi yo'q")

### Added
- The home page has the link to Shopping Journey beside the title of its map, as the map page does.

## 2026-12-26 — Shopping Journey: one way through several stores (0.6.0)
Source: Khusniddin, 2026-12-26 ("yangi Shopping Journey funksiyasini qo'shmoqchiman"; "o'zgarishlarimiz menga yoqdi mainga push qil")

### Added
- Shopping Journey: choose up to 8 stores and get the shortest way through all of them, with numbered stops, across both floors.
- "Bordim" marks a store as visited and opens the way to the next one; adding or removing a store plans the way again.
- The bot has a "Shopping Journey" button: choose the stores by category or name, then open the way in the Mini App.
- The help page explains it in both languages.
### Changed
- The hint beside the title of the floor map is gone, on the home page too; a short link to Shopping Journey stands beside the map title.
- In the admin panel the mouse becomes a hand over every choice.

## 2026-12-26 — The word "do'kon" finds the stores (0.5.1)
Source: the final check of the live site against docs/PRD.md 9.1 (Stage 6)

### Fixed
- A search for "do'kon", "dokon", "дўкон", "магазин" and the like lists the stores, on the site and in the bot. Since the demo stores got brand names it found nothing.

## 2026-12-26 — The bot finds stores, and the site feels at home in Telegram (0.5.0)
Source: Khusniddin, 2026-12-25 (Stage 5; "qora dizayn ma'qul kelmadi, o'z dizaynimizda qolsin"; the robot after a little scrolling)

### Added
- The bot has a menu: find a store by name or category, promotions, floor maps, about us, address and hours, contacts, language.
- Any text sent to the bot is a search, with the same results as the site, in every spelling.
- A store comes with its picture, floor, phone and a button that opens the map on the right floor inside Telegram.
- The bot remembers the chosen language and forgets it with /delete, after a block, or after 180 days without a visit.
- Inside Telegram the site has the Back button, bars in the colours of the page, and a map that can be moved without closing the window.
- Help pages in both languages, sitemap.xml and robots.txt.
- Security headers for the shopper pages: only our own scripts and Telegram's may run.

### Changed
- On the home page the robot appears after a little scrolling; on the other pages it is there at once.
- Links to Telegram and to the city map open outside the site when it runs inside Telegram.

## 2026-12-26 — Admin panel (0.4.0)
Source: docs/STAGES.md, Stage 4; the design as Khusniddin asked for it on 2026-12-25 ("minimalistik, premium va foydalanishga qulay admin panel")

### Added
- Admin panel at `/admin`: login with email and password, at most 5 wrong tries for one email in 15 minutes.
- Stores, categories, promotions, names of floors and places, and the details of the mall can be added and changed there; the site shows a change at the next request.
- The first page of the panel shows how many stores, categories, active promotions and free places there are, and every place of both floors; a tap on a free place opens a new store there.
- Lists of stores and promotions with search (Latin and Cyrillic), filters and sorting; pictures are chosen from a gallery of ready ones.
- History of changes: who changed what and when, saved together with the change itself.
- `scripts/seed-admin.ts` creates the first admin; `docs/ADMIN_GUIDE.md` explains the panel.

## 2026-12-25 — A clean first screen on a computer (0.3.4)
Source: Khusniddin, 2026-12-25 (screenshot: the title of the stores shows at the bottom of the first screen)

### Fixed
- On a computer the home page opens with the banner and the categories only; the title of the stores no longer shows at the bottom without its stores.

## 2026-12-25 — The map stands higher on a computer (0.3.3)
Source: Khusniddin, 2026-12-25 (screenshot: the bottom corners of the map frame touch the end of the screen)

### Fixed
- On a computer the map page shows the whole frame of the map with air under it; on a laptop the map becomes a little smaller to fit.

## 2026-12-25 — The whole picture in the card on a phone, the map opens with Prada (0.3.2)
Source: Khusniddin, 2026-12-25, after opening 0.3.1 on a phone ("rasm to'liq ko'rinmasdan noto'g'ri joyi kesilib ko'rinyabdi")

### Changed
- The map opens with the way from the first entrance to Prada, not to Dior.

### Fixed
- On a phone the card of a chosen store shows the whole picture, not a narrow part of it.
- The card under the map, before a tap and after it is closed, has the same low form; it was still the large one.

## 2026-12-25 — The whole floor on a phone screen (0.3.1)
Source: Khusniddin, 2026-12-25, after trying the map in Telegram on a phone ("xaritadagi elementlar juda katta", "qo'l bilan surishga sabab bo'lmoqda")

### Changed
- On a phone the map is drawn high instead of wide: all of the floor is on the screen and nothing has to be moved sideways.
- On a phone the service rooms show only their icon; a tap tells the name and draws the way.
- On a phone the card of a chosen store is half as high: three short lines and a round call button.
- "Visit us" is one short line: the phone number and the Telegram bot are links themselves, without buttons that repeat them, and the note about the demo moved to the bottom of the page.
- The robot steps aside while the map is in the lower part of a phone screen.

## 2026-12-25 — Interactive floor map and a helper robot (0.3.0)
Source: Khusniddin, 2026-12-25 ("Xarita telefonda ham qulay ishlasin va dizayni hozirgi saytimizga mos bo'lsin")

### Added
- Floor map: two floors with all 24 stores. A tap on a store shows the way to it, the pin and its details.
- Service rooms on the map (bank, toilets, pharmacy, gym and others). They can be tapped too.
- The way can begin at either of the two entrances, on the second floor at either escalator. The nearer one is chosen first.
- Zoom with two fingers or with buttons. One finger moves the map sideways and scrolls the page.
- On a phone the chosen store comes up from the bottom as a small card.
- The same map on the home page, under the stores.
- "On the map" buttons in the catalogue and on the store pages, and the map in both menus.
- A helper robot in the corner of every page: the Telegram bot, stores, promotions, bank, toilet, opening hours.
### Changed
- The promotions on the home page open with Family weekends instead of a store.
- The pause button of the site also stops the moving line on the map.
- More air between the parts of every page.
- Larger words in the menu at the top on computers.
### Fixed
- After a release the browser asks for the new icons at once.
### Removed
- The LEGO promotion in the demo data. On the live site it disappears after scripts/hide-promotions.ts is run there. The LEGO store stays.

## 2026-12-25 — The home page opens with calm store pictures (0.2.9)
Source: Khusniddin, 2026-12-25 ("Lego do'koni rasmi juda ko'zni qamashtiradigan holatda")

### Changed
- The store carousel on the home page opens with Starbucks in the middle, BlackBerry on the left and Gucci on the right. LEGO is the last card.

## 2026-12-25 — Wider pages and more promotions (0.2.8)
Source: Khusniddin, 2026-12-25 ("ikki tomondan juda katta joy ochiq qolib ketyabdi", "aksiyalar sonini oshirish kerak")

### Added
- Four promotions: Season of sweets, Friday evening, Starbucks and LEGO. Each section of the promotions page now has four.
### Changed
- Pages are wider on large screens, with less empty space on both sides. Phones look the same.
- Promotion photos are sharper on large screens; phones still download the small file.
- The home page shows up to eight promotions instead of four.

## 2026-12-24 — The title without the hat (0.2.7)
Source: Khusniddin, 2026-12-24 ("Mall ustidagi qalpoqni olib tashlab ko'rsat")

### Removed
- The winter hat on the title of the home banner. The snow and the frost stay.

## 2026-12-24 — The site and the bot open faster (0.2.6)
Source: Khusniddin, 2026-12-24 ("bot juda sekin ochilmoqda"; chose "Reliz: 1 kunlik kesh")

### Changed
- Shopper pages come from a server near the visitor, also when our own server is asleep. A change can take a minute to show; after a long pause the first visitor may still see the page of the day before.
- The page no longer waits for a separate style file before it draws anything.
### Fixed
- The title of the banner no longer runs out of its panel for a moment while its font is loading.

## 2026-12-24 — 24 stores, close-up pictures, frost on the banner and a faster start in Telegram (0.2.5)
Source: Khusniddin, 2026-12-24 (slow bot opening, title, hat, pictures, more stores, tag, frost)

### Added
- 12 more demo stores: 24 in all, 12 on each floor, and 14 zones on each floor.
- The home banner has a new title, MOHIR MALL under two arches, with a winter hat and frost in the corners.
### Changed
- Store pictures show the goods from close up, and all six promotions have real photographs.
- Phones get a smaller banner video, and browsers keep static files between visits.
### Fixed
- Telegram's loading screen goes away as soon as the page can be used, not when everything has loaded.

## 2026-12-24 — Brand names, elegant pictures, a new logo and falling snow (0.2.4)
Source: Khusniddin, 2026-12-24 ("reliz qil, bazani ham yangila")

### Added
- A category for sweets and cafes, with Starbucks, BlackBerry and Safia.
- Snow falls over every page. The pause button in the header stops it.
- The header menu has a link to the home page.
### Changed
- The 12 demo stores carry the names of well-known brands. They are only examples: the brands have nothing to do with this project, and the site says so.
- Every store has a new picture of an elegant interior, made with AI.
- A new logo: two thin arches on a brass line, with "Savdo markazi" under the name.
- Headings, store names and the header menu use a serif font; category and floor are small capitals in brown.

## 2026-12-24 — The banner video also shows the inside of a mall (0.2.3)
Source: Khusniddin, 2026-12-24 (sent the joined video, "reliz qil")

### Changed
- The home banner video is 12 seconds long: our building first, then shops and visitors inside a mall. The animated picture for browsers that refuse the video is made from it.

## 2026-12-24 — The banner moves without pressing play (0.2.2)
Source: Khusniddin, 2026-12-24 ("kimdir playni bosishi kerak emas").

### Fixed
- The home banner moves by itself also where the phone or the in-app browser refuses to start a video, for example in Low Power Mode: an animated picture is shown there, and the video starts at the first touch.

## 2026-12-24 — Bot opens the home page, faster carousels, contacts (0.2.1)
Source: Khusniddin, 2026-12-24 (review of the live 0.2.0)

### Added
- scripts/demo-contacts.ts puts the new phone and address into a database that was seeded before.
### Changed
- The carousels move every 2 seconds instead of 4.5.
- Categories have a light background, an emerald edge and a solid emerald icon, and the catalogue filters have clearer borders.
- The mall and all 12 stores show the phone +998 55 500 05 07; the mall address is Maxtumquli ko'chasi, 112.
### Fixed
- The bot button opens the home page. It still opened the Sarbon demo store, left over from 0.1.0.

## 2026-12-23 — Shopper portal, search and the new design (0.2.0)
Source: docs/STAGES.md, Stage 2; Khusniddin, 2026-12-23 ("reliz qil")

### Added
- Home, store catalogue, store, promotions and "About us" pages in Uzbek and Russian; the language switch keeps the page and the filters.
- Search that finds a store in any spelling (do'kon, dokon, дўкон, sharf, şarf), with the exact match first, plus category and floor filters.
- Live search while typing, limited to 60 searches a minute per address; the plain form works without JavaScript.
- Discount badges, days left, and the store's current promotion on its card.
- Own design: logo, emerald colours, Manrope font, a phone menu at the bottom, link previews, and our own 3D pictures of the building and 12 storefronts.
- Movement: a building video in the banner, store and promotion carousels, smooth entrances and hover effects, with one pause button. Off with reduced motion, data saving or a weak phone.
- Scripts for a live database that was filled before: search:reindex and demo:pictures.
### Fixed
- An address with thousands of slashes no longer keeps the server busy.
- A database that drops the connection later gives the 503 page instead of a 500 error.

## 2026-12-22 — Skeleton, database, live deploy and Telegram bot (0.1.0)
Source: docs/STAGES.md, Stage 1

### Added
- Express 5 and TypeScript server with /uz and /ru routes, 404 and 503 pages, and GET /health with version, commit and database state.
- MongoDB Atlas models, indexes and repeatable demo seed (2 floors, 5 categories, 12 stores).
- Demo store page read from the database.
- Telegram bot: /start sends a button that opens the store page inside Telegram; the webhook requires a secret.
- Automated tests, GitHub Actions and a Vercel release gate that keeps the old version live when tests fail.
- Database backup script with a restore check on a temporary local server.
- docs/DEPLOY.md with deploy, rollback and restore steps.
