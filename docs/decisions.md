# Decisions

Every decision someone could question later: a library, database, architecture,
hosting, data format, or an approach tried and rejected. Newest first.
Never edit an old entry: add a new one that supersedes it and say so.

<!--
## YYYY-MM-DD — <the decision, one line>
Why: <the reason, with the number or evidence that settled it>
Rejected: <alternatives and why not>
Revisit when: <the condition that would change it>
-->

## 2026-12-27 — The admin link stands in the header, before a UZ | RU switch
Why: the developer asked for the link at the top, before the languages, and for a real switch instead of one word. Both languages are now visible and the green half shows the current one. The whole switch is one ordinary link (76 x 44 px, 68 on phones), so it works without JavaScript and the browser keeps the filters of the page. ASSUMPTION: the link stays on the home page only, as before. Supersedes the place (the footer) in "The home page links to the admin panel" of 2026-12-26; the login and its limits are unchanged.
Rejected: a checkbox-like button (needs JavaScript to open the other page); flags (a flag is a country, not a language); the link on every page (shoppers would press it).
Revisit when: a third language is added, or shoppers often open the login page by mistake.

## 2026-12-27 — 1.8.0 is released with Smart Search switched off
Why: the developer tried it on localhost and asked for main on 2026-12-27 at 21:42. With `SMART_SEARCH` empty the search answers as in 1.7.0, so the release and the switch can be checked one after the other. Rollback: take the switch away, or Vercel Instant Rollback to 1.7.0. Nothing in the database changes.
Rejected: waiting for the end of the grading.
Revisit when: Smart Search is switched on.

## 2026-12-27 — Smart Search 2.0: our own Damerau-Levenshtein, only after the ordinary search found nothing
Why: on 68 wished searches the ordinary search answers 17, the new one 58 and asks a right question for 8 more. On 116 unrelated words the only new guess is a question ("bosh" → BOSS). Fuse.js 0.3 found 52 and was wrong on 16. It needs no library, no change of the database and no extra query; a corrected search takes about 1.5 ms instead of 0.15 ms. The words come from the open stores that were just read, so a hidden store cannot appear. Below the certainty limits it only asks.
Rejected: Fuse.js (more wrong answers), a search service or an AI model (money and another place for the visitors' texts; 24 stores), MongoDB Atlas Search (the free tests run without Atlas), saving the texts that found nothing (privacy: only counts are kept).
Revisit when: there are several hundred stores or a catalogue of products.

## 2026-12-27 — The suggestions of the home page have their own address and counter
Why: the independent review showed that typing on the home page used up the 60 searches a minute of the whole Wi-Fi address. /api/suggest allows 300 a minute, counted in memory like the page views; /api/search keeps its limit.
Rejected: a higher limit for every search (weaker protection of the shared counter).
Revisit when: the suggestions make a noticeable load on the database.

## 2026-12-27 — 1.7.0 is released before the end of the grading, with QR navigation switched off
Why: the developer chose it on 2026-12-27 at 21:35. With `QR_NAV` empty a shopper sees no difference from 1.6.0 (the pages of both were compared). Rollback: Vercel Instant Rollback to 1.6.0.
Rejected: switching it on in the same step (Telegram's own scanner has not been tried yet).
Revisit when: QR navigation is switched on.

## 2026-12-27 — The sign of the visitor's place is red and beats like a heart
Why: the developer asked for it after the first scan with a phone: a still green sign was hard to find among the shops. It is the same QR corner, on the map and in Shopping Journey, and beats in its place, so it does not look like live GPS. Supersedes only the colour of the entry below. It stands still for a visitor who has switched animations off.
Rejected: a different sign in Shopping Journey (the same place would look like two things).
Revisit when: visitors take it for the pin of the store, which is red too.

## 2026-12-27 — The marked place on the map has the sign of the QR codes, not a blue dot
Why: the developer's brief for QR navigation says that a marked place must not look like live GPS. A blue dot and a crosshair promise that the place moves with the phone; it does not. The corner of a QR code already stands for the place in Shopping Journey and on the printed signs. Supersedes only the look of the dot of 2026-12-26.
Rejected: two different signs, for a scanned and for a shown place (one more thing to understand, and the ways are the same).
Revisit when: the map can really follow a visitor.

## 2026-12-27 — One button "I am here": on the map itself, with the scanner of QR navigation
Why: two features had each put a button with the same name on the map page. The one on the map stays, because the visitor does not leave the map; with `QR_NAV=on` it also offers the scanner, and both pages read the same `at` (a QR point, a store or a service room). Service rooms have their own net, so no way of Shopping Journey changed.
Rejected: two buttons (nobody knows which to press); only the button that opens the journey page (no way from or to a service room).
Revisit when: visitors look for the scanner and do not find it behind the button.

## 2026-12-27 — A QR code on the wall holds only the address of a point, and the points are in the code
Why: the developer wants no GPS, no registration, no paid service and no new collection. The code says `<site>/q/<id>`; `/q/<id>` checks the id against eight points in `src/lib/navPoints.ts` and leads to `/<lang>/journey?at=<id>`. A point is also a place in the net of ways, so an admin who could add one freely could also draw a way through a wall. A test over all points and stores found no way through a wall, and the 1160 ways of before are the same.
Rejected: the points in MongoDB (a new collection and a form for something that changes when the building does); the whole journey inside the code (an old print could never be corrected); GPS (inaccurate indoors and needs a permission).
Revisit when: the mall wants to move or add signs without a developer.

## 2026-12-27 — QR navigation is switched by QR_NAV, and a printed code works while it is off
Why: the release must be easy to take back. Without `QR_NAV=on` no page changes and the admin section is not there, but `/q/<id>` still opens the plain map, because paper on a wall cannot be rolled back. The version is released with the switch off first; a rollback to a version older than 1.7.0 would answer 404, so the signs are printed only after it.
Rejected: a constant in `features.ts` (every change would need a commit); 404 while it is off.
Revisit when: the feature has been on for a season without trouble.

## 2026-12-27 — The marked place is not remembered
Why: the developer asked that no movement is stored without consent. The place is only in the address of the page. The journey kept in the browser for 12 hours has the stores and the visits, not the place, and the statistics do not get it. ASSUMPTION: the ordinary request log of the hosting contains the address of a page, as for every page; our code logs nothing.
Rejected: keeping the last place in the browser (it would be old and wrong a minute later); counting scans of each point (useful for the mall, but needs its own decision).
Revisit when: the client asks which signs are used.

## 2026-12-27 — The site's own scanner uses Telegram's reader, the browser's, or the small `qr` package
Why: the camera app of a phone opens our address in the browser, which does not know a journey begun inside Telegram. The scanner on the page keeps it. Telegram has a reader of its own, Android's Chrome too; an iPhone has none, so the `qr` package (already chosen for the coupons, served from our site) reads there. It is loaded only after the button is pressed. The text of a code is never opened: only the number of a point is taken from it.
Rejected: a second QR library; opening whatever address the code contains.
Revisit when: Safari gets BarcodeDetector.

## 2026-12-27 — 1.6.0 is released before the end of the grading, with the coupons switched off
Why: the developer wrote "reliz qil" on 2026-12-27 at 17:58. This replaces "release after the grading" of the same day. The live site changes little: coupons stay off until `COUPONS` is set, so only the "Aksiyalar" tab of the Analytics page is new. Rollback: Vercel Instant Rollback to 1.4.0.
Rejected: switching the coupons on in the same step (a phone as the cashier's camera has not been tried yet).
Revisit when: the coupons are switched on.

## 2026-12-27 — Promotion analytics: the rate follows the coupons that were given in the period, the drawing follows the day of the use
Why: 340 used of 1 200 given has to mean the same coupons, so the rate can never pass 100%. The drawing answers another question (how busy was the till on that day), so there a use stands on its own day. Coupons are counted from their own records: nothing to count twice, and a use that was taken back leaves the numbers by itself.
Rejected: used in the period / given in the period (over 100% in a week with few new coupons); counters in the sums of the day (they drift when a use is taken back).
Revisit when: coupons are deleted before the 13 months of the statistics are over.

## 2026-12-27 — The way from the view to the till has no percentages for one channel
Why: who presses "get the coupon" on the site gets it in the bot, so the steps inside one channel are not the same people. Views are times, not persons, and the page says so. Coupons of people who refused the statistics are in the totals but not among the steps, because their views are not counted either.
Rejected: following one person from the view to the till (no tracking of single people was decided on 2026-12-26).
Revisit when: login with Telegram works on the site itself.

## 2026-12-27 — ASSUMPTION: a promotion with a coupon stands first in "For you" and on the card of its store
Why: it is the only promotion that a visitor can take along, and its mark has to stand beside the right promotion. Who said "discounts" still sees a percentage first.
Rejected: no change of the order (the mark would often be hidden behind the first promotion).
Revisit when: the numbers show that promotions without a coupon get far fewer views.

## 2026-12-27 — Cashiers: no limit for one login name, limits by the cashier's own number after the login
Why: the independent review closed all tills from one phone on the shared Wi-Fi (600 openings of the login page) and locked a cashier out with five wrong passwords. The passwords are 12 random characters made by the system, so guessing is hopeless anyway.
Rejected: 5 tries for one login as for the admin (anybody can use it against the cashier); a list of allowed addresses (the mall has one address for all).
Revisit when: cashiers may choose their own passwords; then a limit for one login is needed again.

## 2026-12-27 — Digital coupons: the plan is approved with seven corrections; 1.5.0 is built on its own branch
Why: the developer read the plan (coupons in 1.5.0, full analytics in 1.6.0, release after the grading) and asked for seven corrections before the code. The next entries are the answers. The code is written locally; push, merge, release, the live database and the live bot each need a separate OK.
Rejected: everything in one release (three new interfaces at once, faults are hard to find).
Revisit when: the developer asks for another order.

## 2026-12-27 — A coupon used by mistake: the cashier takes it back within 10 minutes, later only the admin
Why: a customer must not lose a coupon because of a wrong tap. The cashier can undo only the own operation, once for each coupon, and the coupon becomes active again. Each undo stays in the record of the coupon (when, who), so repeated undoing can be seen. A late repeat of the first request cannot use the coupon again: its number is kept in the undo.
Rejected: no undo (the shop would give a discount "by word"); an undo without a limit (one coupon could give many discounts).
Revisit when: the admin sees many undos of one cashier.

## 2026-12-27 — Rollback keeps the coupons: own copy of the promise, own collections, and a "redeem" state
Why: a campaign keeps its own copy of the title, the terms, the discount and the name of the store. Then even 1.4.0, which can delete a promotion, cannot take the promise away from a customer. First step in trouble: `COUPONS=redeem` (no new coupons, given ones work). Second: Instant Rollback; the old code does not know the new collections and leaves them alone. Time lost while the tills did not work is given back by moving the last day, which also moves the given coupons.
Rejected: reading the promise from the promotion (lost when it is edited or deleted by the old version).
Revisit when: a change of the data model is needed that the older version cannot live with.

## 2026-12-27 — Telegram identity: signed initData only, 3 hours, in a header; supersedes "Mini App uses no user identity"
Why: a coupon belongs to a person, so the condition of the 2026-12-20 decision is met: the signature is checked on the server first (HMAC-SHA256 with the bot token, compared in constant time). Also refused: a field that comes twice, a time in the future, data older than 3 hours, a bot, a text over 4 KB. It travels in the Authorization header, so it is in no address and no log, and another site cannot make the browser send it. When it is too old, the page sends the visitor to the bot, which always works.
Rejected: `initDataUnsafe` (can be typed by anybody); 24 hours (a stolen text works longer); one hour (the visit to the mall is longer than that).
Revisit when: Telegram changes the format, or visitors often see "open it again".

## 2026-12-27 — Two at the same moment: the database decides, not the order of our questions
Why: giving a coupon is one transaction (counter below the limit, mark of the person, coupon). Using it is one update with all conditions in the filter: active, this shop, not expired. Undoing and cancelling both write to the campaign, so they cannot pass each other. Each of these has a test with many requests at once.
Rejected: read, check, then write (two tills both read "active"); a lock in the memory of the server (Vercel runs several copies).
Revisit when: one campaign gives more than about 15 coupons a second (the free database allows 100 operations).

## 2026-12-27 — /delete and coupons: the coupon loses its owner, a mark without a number stays until 30 days after the campaign
Why: after /delete the active coupons are cancelled (the bot asks first), and the link between the person and the coupons is cut. Only a mark stays: HMAC of campaign and Telegram number with `COUPON_SECRET`. It says "somebody already had one" and nothing else; the number cannot be read from it without the secret. This partly supersedes 2026-12-26 "a list of hashed chat numbers" being rejected: there it was for statistics, here it stops endless coupons, it ends by itself, and the bot says it openly.
Kept: mark: campaign end + 30 days; coupon without a person: 13 months, for the report; Telegram number: never.
Rejected: deleting everything (claim, use, /delete, claim again); a plain hash (all Telegram numbers can be tried).
Revisit when: a lawyer or a real customer of the mall asks for another rule.

## 2026-12-27 — Coupon numbers: one record is one coupon, and the rate looks at the coupons given in the period
Why: reports count the coupon records themselves, so nothing can be counted twice, and an undone use disappears from the number by itself. Rate = used among the coupons given in the period / given in the period; it still grows while they are valid, and the page says so. Coupons of people who refused the statistics are in the totals of the shop but not in the funnel, because their views are not counted either. Views are "times", not people, and are written so.
Rejected: used in the period / given in the period (can be over 100%); separate counters.
Revisit when: reading the records takes longer than a second.

## 2026-12-27 — The QR changes every 30 seconds; supersedes the static QR of the plan
Why: the developer pointed at the risk that somebody else uses the coupon from a screenshot. The QR and four digits beside the code change every 30 seconds, like in a bank app. They are computed on the customer's phone, so the open page works without internet too. The till refuses digits older than about a minute, so a picture sent to a friend does not work. The code became shorter (8 signs), because the digits protect it too.
Limit: a friend who gets the digits by phone at the till can still use it; the coupon works once anyway, and the shop loses nothing.
Rejected: a static QR with a warning (first version of the plan); asking for a name or a phone number (personal data).
Revisit when: tills often refuse honest customers (clocks, slow scanning).

## 2026-12-27 — The 0.0.0.0/0 Atlas entry no longer expires (supersedes the 2026-12-22 one-week entry)
Why: The project is reviewed after the 2026-12-27 deadline and stays in the portfolio; with the old entry the live site would lose its database around 2026-12-29. The developer changed it.
Rejected: Renewing it every week — one forgotten renewal takes the site down.
Revisit when: The demo is no longer shown (delete the entry), or the hosting gets fixed outgoing addresses.

## 2026-12-26 — The visitor shows on the map where they stand; the phone does not look for them
Why: GPS is unreliable inside a building and cannot tell the floor. A tap on the nearest store or room is enough, works in every browser and in Telegram, and asks for no permission. The place is only in the address (`at=z-1-03`, `at=r-1-bank`): never saved, never counted. The ways come from the same net as Shopping Journey.
Rejected: GPS (see above); Bluetooth beacons or Wi-Fi positioning (equipment in the building, and a browser cannot use them everywhere).
Revisit when: phones can find a place inside a building without equipment and permissions.

## 2026-12-26 — The heat map compares every store with the first one of the whole mall
Why: the colours stand for shares of the store that was chosen most (from 70%, 50% and 25%), so both floors have the same measure and the page works with 20 choices and with 20,000. It counts drawn ways and journeys, which are already in the sums of 1.3.0: no new counting and no change of the database. Below 10 choices for the first store the page warns that the colours may change quickly.
Rejected: fixed limits such as "40 and more is red" (wrong as soon as the traffic changes); colours for each floor on its own (red upstairs could mean less than yellow downstairs); openings of the card as a choice (many come from the catalogue and have nothing to do with the map).
Revisit when: one store is far ahead and all the others stay green.

## 2026-12-26 — 1.3.0 goes live before the submission
Why: the developer looked at it on localhost, approved it and asked for the release now, after hearing that the mentors will grade the live site and that a real phone and Telegram were not tried yet. No change of old data and no new webhook settings; counting starts only with `STATS=on`. This supersedes the earlier choice to keep 1.0.2 until the grading is over.
Rejected: waiting for the end of the grading; releasing 1.1.0, 1.2.0 and 1.3.0 one by one (nobody would see the first two).
Revisit when: something breaks on a phone: Instant Rollback to 1.0.2, or `FOR_YOU = false` in `src/lib/features.ts`.

## 2026-12-26 — The chart of the page views has its own time: 24 hours, 30 days, 12 weeks or 12 months
Why: the developer asked for the page views by the hour above the visits, with a switch to day, week and month. With "7 days" chosen above, a week or a month would be a single point, so each step shows its own length, up to the last chosen day. Hours that have not come and days nobody counted are gaps, not zeros.
Rejected: steps inside the chosen period only; adding up the same hour of all chosen days (easily taken for one day).
Revisit when: the admin wants to compare the hours of a whole week.

## 2026-12-26 — Statistics of a journey: the choice at its beginning, and 50 different sets in a record
Why: 24 stores give millions of possible sets, and a public address writes them, so the record needs an end. When it is full, a set that came only once makes room; otherwise the first 50 of the morning would keep a popular one out. The journey is counted once, when the way is first shown: stores added later are not in it, and the page says so.
Rejected: all sets (grows without end); a number for each journey (could be followed).
Revisit when: the list of popular sets matters for a decision of the mall.

## 2026-12-26 — The home page links to the admin panel
Why: the developer asked for a way in from the main page. The address was never a protection: the login, the limit of wrong passwords and the "noindex" of the panel stay as they are. A small link in the footer of the home page only, so that shoppers do not take it for a part of the shop.
Rejected: a button in the menu (shoppers would press it and meet a password form); a link on every page.
Revisit when: a real mall runs the site, or somebody locks the admin out on purpose (open question 24).

## 2026-12-26 — "For you" is a rule by category; the answers stay in the browser and travel in the address
Why: there are 24 stores, four in each category, so a plain rule finds everything an AI could, and the mall can explain why a store is shown. The answers are kept in localStorage: no registration and no profile in the database. The home page stays one kept copy for everybody; the section is fetched by address, so equal answers share one copy. That address can appear in the logs of the hosting, therefore the window says that the answer is sent without a name. Four stores and one promotion (three for "discounts"), as in the design the developer approved; the plan had said up to six.
ASSUMPTION: the order inside a category moves on every day, so that each store gets its turn.
Rejected: AI recommendations (nothing to learn from 24 stores); a cookie with the answers (the home page could not be kept for all); choosing in the browser (every visitor would download all stores).
Revisit when: the mall has many more stores, or wants paid places.

## 2026-12-26 — Fewer than 20 events before: the number is shown instead of a percentage
Why: from 1 visit to 2 is "100% more", which says nothing about the mall. The plan named misleading percentages on little data as the main risk of this page. A day when nobody was counting is a gap in the chart, not a zero, and then no comparison is shown.
Rejected: always a percentage; hiding the comparison without a word.
Revisit when: the admin asks for percentages on small numbers.

## 2026-12-26 — Statistics are sums of the day, counted in one transaction, off until STATS=on
Why: the developer wants numbers for the admin without following people ("Alohida odamlarni kuzatish shart emas"). The browser sends the events, because Vercel answers most page views without our server. MongoDB keeps only sums for each day, channel, language and kind of device, for 13 months. The random number of a parcel and the sums are saved in one transaction: in a test with a crash between the two writes the transaction counted the parcel once, without it the parcel was lost. `STATS` is a setting and not a line of code, so merging this cannot start the counting on the live site by itself.
Rejected: one record for each event (fills the free 0.5 GB and could show the path of one person); counting on the server (kept pages are not seen); Vercel Web Analytics (one month of data on the free plan).
Revisit when: the numbers are needed for one more question that sums cannot answer.

## 2026-12-26 — Refusing the statistics: a cookie of the server on the site, a mark in the bot's record; /delete removes the mark too
Why: Safari deletes after 7 days what a script has stored, not a cookie of the server. The cookie is the same "1" for everybody. In the bot the refusal needs the chat number, and /delete promises to keep nothing, so after it the chat is unknown again and is counted; the bot has to say so in its answer (interface part of 1.1.0). This adds one yes/no field to the promise "only the chat number, the language and the time"; the help page has to name it before the release.
Rejected: remembering the refusal after /delete (would break the promise of /delete); a list of hashed chat numbers (still personal data).
Revisit when: visitors ask why they are counted again.

## 2026-12-26 — 1.0.2 is submitted, and the live site does not change until the grading is over
Why: the developer decided it: a stable site matters more than one more feature while the mentors look at it. Statistics, onboarding and recommendations (1.1.0 to 1.4.0) are built meanwhile on their own branch, with a test database and the development bot, and reach main only later. Documents such as PORTFOLIO.md may still go to main: they change no page of the site.
Rejected: releasing the new features during the grading (a fault would be seen by the graders).
Revisit when: the grading is over, or a fault stops the site.

## 2026-12-26 — The bot's buttons: one emoji each, green only for the main step
Why: the developer wanted the buttons warmer. Telegram draws the buttons itself; a bot can choose the words, an emoji and since Bot API 9.4 one of three colours (blue, green, red). Green is the colour of the site, and one green button shows where to go. Older apps show it without the colour.
Rejected: custom emoji icons in our own style (the owner of the bot needs Telegram Premium or a Fragment username); every button in a colour (then none stands out); red for deleting the data (it would be the loudest button of the menu).
Revisit when: the bot's owner has Telegram Premium.

## 2026-12-26 — Shopping Journey goes out as 0.6.0, before 1.0.0
Why: the developer tried it on localhost and in the dev bot, liked it and asked for it on main ("mainga push qil"). It changes no data, needs no new webhook settings, and one line (`JOURNEY` in `src/lib/features.ts`) takes it away. This supersedes "comes after 1.0.0" in the entry about the separate page below.
Rejected: waiting for 1.0.0 (the finished feature would miss the submission if time runs out); putting it on main switched off.
Revisit when: it causes a problem on the live site: switch it off first, then look for the cause.

## 2026-12-26 — Shopping Journey on a phone: the whole floor and the next store on one screen, only the names of the journey
Why: the developer tried it on a phone: the map filled the screen and still did not fit, the cards were too big, "too much detail". Now the drawing is 17 to 25rem high, other stores and room names are left out there, and the number in the list marks a visit. On a wide screen a click on a store in the drawing adds or removes it, an entrance starts the way there, an escalator opens the other floor (ASSUMPTION: this is what the asked-for hand cursor should mean; a hand over something that does nothing would mislead).
Rejected: the hand cursor alone; clickable stores in the small phone drawing (narrower than a finger); a zoomable map (one more thing to learn).
Revisit when: visitors on phones miss the names of the other stores.

## 2026-12-26 — Shopping Journey is a separate page, keeps its state in the address and comes after 1.0.0
Why: The developer approved the plan with "after 1.0.0", so a new feature cannot delay the submission. `/journey` has its own controller, script and style file; the map page only gets a link. The chosen and visited stores are in the address, and in the bot in a link inside its own message, so the database and the promise "only the chat number, the language and the time" stay as they are. `src/lib/features.ts` switches the page, the links and the bot button off together.
Rejected: Journeys in MongoDB — a new collection, more personal data and a live database change. The journey inside `map.js` — a mistake there would break the map that already works.
Revisit when: Visitors want to share a journey between devices or see old ones.

## 2026-12-26 — A journey tries every order, at most 8 stores, with one order for both drawings
Why: With 8 stores every order of one floor takes about 7 ms, so the answer is exact. The wide and the phone drawing have different shapes: planned separately, 254 of 400 random journeys of 5 stores had different numbers on the two. The order is therefore the shortest for the sum of both. The floor where the visitor stands is finished first, so nobody rides the escalators twice.
Rejected: "Always the nearest store next" — simpler, but often a longer way. An outside route library — the building has under 40 points.
Revisit when: The real floor plan of a client replaces the demo drawing, or more than 8 stores are needed.

## 2026-12-26 — A search for the word "store" lists every store when no store is called so
Why: the final check showed that "do'kon" on the live site finds nothing, although the README and PRD F3 use this very word as the example: the brand names of 0.2.4 removed the last store with it. A shopper who types it wants to see the stores. Only five normalised words, only when nothing else matches, filters still apply. ASSUMPTION: the developer has not been asked.
Rejected: adding the word to the keywords of 24 stores (a change of live data, and the admin would have to repeat it for each new store); changing only the README (the empty page would stay).
Revisit when: shoppers type other general words.

## 2026-12-26 — Commits made in the cloud carry the developer as author and Claude as co-author
Why: the developer asked for it ("ha mening nomimda"): GitHub counts contributions by author, and the commits of 26 December were written as "Claude". The co-author line still says who wrote the code. Old commits stay as they are.
Rejected: rewriting the history (it would break main and the release tags).
Revisit when: the developer wants it otherwise.

## 2026-12-26 — Forgetting a blocked chat gives up after 8 seconds and asks Telegram to repeat the message
Why: grammY answers "received" after 10 s. A database that hangs longer lost the deletion, and its late error stopped the server and wrote the bot's token to the log (reproduced in a review with a paused MongoDB). Now the route answers 503 in time and Telegram sends the message again.
Rejected: a time limit on the MongoDB query (`timeoutMS`): the reviewer tried it and the query still hung after 20 s.
Revisit when: grammY catches late errors itself.

## 2026-12-25 — The site keeps its own colours in every Telegram theme; supersedes "in a dark one it takes Telegram's background and text"
Why: the developer looked at the dark version and does not like it ("o'z dizaynimizda qolsin"). Only Telegram's bars above and below the page change: they take the colours of the page. This changes the "theme colour" part of F10 in the PRD. The dark version can be found in the history (commit 183f301).
Rejected: a switch between light and dark (nobody asked for it).
Revisit when: visitors ask for a dark look.

## 2026-12-25 — On the home page the robot appears only after a little scrolling
Why: the developer asked for it: at the opening it covered the categories. It comes after 120 px and is away again at the top. The other pages keep it from the start. Without JavaScript it is always there, so nobody loses it.
Rejected: hiding it at the opening of every page (the request names the home page only).
Revisit when: the developer wants the same on other pages.

## 2026-12-25 — Until a language is chosen, the bot follows the visitor's Telegram, also after /delete
Why: the plan said "Uzbek after /delete". A visitor with a Russian Telegram would then get Uzbek answers right after asking to be forgotten. The language of Telegram comes with each message, so nothing has to be stored. A record appears only when a language is chosen. The time stamps of Mongoose are off, because the PRD allows only the chat, the language and the last activity.
Rejected: always Uzbek (simpler, worse for Russian speakers); a record for each visitor.
Revisit when: a third language is added.

## 2026-12-25 — In a light Telegram the site keeps its own colours; in a dark one it takes Telegram's background and text
Why: the developer chose the cream and emerald look, and Telegram's light theme would replace it with white and blue. In a dark theme a light page is unpleasant, so the page, the panels and the text take the theme's colours, if the contrast is at least 4.5; the green and the gold stay as lighter shades. ASSUMPTION: the developer has not seen it on a phone yet.
Rejected: all Telegram colours (the look of the mall would be lost); no dark look (PRD F10 asks for the theme).
Revisit when: the developer has looked at it in Telegram.

## 2026-12-25 — Telegram's script is loaded only inside Telegram, after the page is drawn
Why: the bot opened the site slowly before 0.2.6. Ordinary visitors do not need this script, and in Telegram the text must not wait for it. Two short scripts stand inside the page; the security policy names them by their hashes, because pages are kept by Vercel and cannot have a new random mark each time.
Rejected: the script in <head> of every page, as Telegram's guide shows; a nonce in the policy.
Revisit when: a feature needs Telegram's script before the first drawing.

## 2026-12-25 — The bot works with buttons under its messages, and any text is a search
Why: a button changes its own message, so the chat stays short, and a visitor can write "sharf" at any moment. Up to 20 stores are shown as buttons, the rest opens in the catalogue. The search is the one of the site, so the results are the same (F9, F12).
Rejected: a keyboard in place of the letters (its labels would arrive as texts and mix with the search); asking "write the name now" and remembering the question (one more thing to store).
Revisit when: visitors do not notice that they can simply write.

## 2026-12-25 — The admin panel gets one small script; every action still works without it (changes "The admin panel works without JavaScript")
Why: the developer asked for a modern panel with convenient search, a visual picture chooser and messages. The browser itself opens the menu and the question before deleting (the popover attribute), so public/js/admin.js only filters the list without a reload, previews the picture, closes messages and shows the password. For that the panel may now fetch from its own address (connect-src 'self'); everything else in its CSP stays forbidden. Search, filters and order are done on the server in memory (24 stores), so no typed text reaches a database query.
Rejected: an admin template or a table library (weight, and styles that the strict CSP blocks); filtering in the browser (the rules would be written twice).
Revisit when: a list grows past a few hundred rows: then page it and filter in the database.

## 2026-12-25 — The history names the changed fields, not their values
Why: "who, when and what" was asked for, and "phone was changed" answers it. ASSUMPTION: old and new values are not needed.
Rejected: keeping old and new values (longer records, and old phone numbers would stay forever, because the history cannot be deleted).
Revisit when: the client wants to undo a change from the history.

## 2026-12-25 — The admin chooses from ready pictures; upload is left for later
Why: the developer chose it on 2026-12-25 (deadline 2026-12-27), as docs/STAGES.md allows when Stage 4 is late. The list stands in src/lib/pictures.ts, because the live server cannot list its folders; a test compares it with the files. An address typed by hand is refused.
Rejected: upload now (needs a Vercel Blob store, sharp and more security checks); a free address field (pictures from strangers' sites).
Revisit when: Stage 5 and 6 are done and time is left, or the client has their own photos.

## 2026-12-25 — After a change the kept shopper pages are deleted by tag, with @vercel/functions
Why: Vercel keeps shopper pages for a minute as fresh and up to a day as old (0.2.6), and the admin must see a change at the next request (F12). All kept pages have the tag "pages"; each save deletes them with dangerouslyDeleteByTag. Purging by tag is free on all plans (https://vercel.com/docs/caching/cdn-cache/purge, checked 2026-12-25). A failed deletion does not undo the save; saving again repeats it.
Rejected: invalidateByTag (one visitor per page would still see the old text); shorter keeping (slower first opening for every shopper).
Revisit when: changes are so frequent that the pages are hardly ever kept.

## 2026-12-25 — Five wrong passwords block the email for 15 minutes, also for the real admin
Why: this is the approved plan (docs/ARCHITECTURE.md 5.3). The independent review showed its price: a stranger who knows the email can keep the admin from logging in. An open login is not affected, and the email is not shown anywhere on the site.
Rejected: counting by email and address together, with a larger limit for the email alone (weaker against guessing from many addresses; possible later).
Revisit when: somebody really blocks the admin this way.

## 2026-12-25 — The admin panel works without JavaScript
Why: forms, redirects and a <details> element for the delete question are enough, and the page can forbid every script except our own files. Nothing to build or to break on a phone.
Rejected: a React panel (a second application and an API to protect).
Revisit when: the admin needs something a form cannot do, for example moving stores on the map with the mouse.

## 2026-12-25 — The map opens with Prada and the first entrance; supersedes the opening with Dior
Why: the developer asked for it and sent a screenshot. The second entrance is nearer to Prada, so the opening is an exception to the rule "begin at the nearer entrance": it holds only while the address names no place. A tap on any store, Prada too, still draws the shorter way.
Rejected: a fixed first entrance for every store, which would send visitors the long way.
Revisit when: the mall wants to show another store first, for example one that pays for it.

## 2026-12-25 — "Visit us" shows each contact once; the note about the demo stands in the footer
Why: the developer asked for a simple, minimal section. The phone and Telegram stood there twice, as text and as buttons. Now the text itself is the link, with the whole line as its target. The note that the mall is invented and the brands are not connected with it must stay visible, so the footer of every page says it in full.
Rejected: removing the note (visitors could take the brands for real tenants); keeping the buttons and removing the text (the number must be readable on a computer).
Revisit when: the client gives real contacts and brands, and the note is no longer needed.

## 2026-12-25 — A phone gets its own drawing of the floor, high instead of wide
Why: the wide drawing was 2.4 times as wide as a phone, and the developer had to move it all the time in Telegram. Made to fit, its names would be about 7 px high. The high drawing (src/lib/phonePlan.ts) keeps every store and room in the same half of the building and shows all of it at 326 x 489 px on a 360 px phone, with store names of 9 px or more. The server writes both drawings into the page and CSS shows one, so it also works without JavaScript.
Rejected: only a smaller wide drawing (names too small, still moved sideways); names in the service rooms on a phone (too small to read, the icon and the card tell enough).
Revisit when: the client sends a real plan of the building.

## 2026-12-25 — The map is drawn again with separate rounded places; supersedes "The map is drawn as a building"
Why: the developer saw the walls, doors and shadows on localhost and did not like them. The entrance and floor switches in the frame stay ("ajoyib"), with the thin border, the card on phones and the snow behind the map. The commit was reverted, so the building drawing can still be found in the history (449b710).
Rejected: a mix of the two drawings, which nobody asked for.
Revisit when: the developer shows an example of the look they want.

## 2026-12-25 — The map is drawn as a building: shared walls, glass fronts, open doors, shadows from plain shapes
Why: the developer found that stores looked like buttons. Rooms now stand wall to wall in blocks, and each has a glass front with a door on the side of its passage. Depth comes from offset shapes, because an SVG blur would be drawn again at every step of the zoom. The map page grew from 13.0 to 15.8 KB (compressed); no new library or picture.
Rejected: Three.js (a large download for Telegram); SVG filters and blurred shadows.
Revisit when: the client sends real floor plans.

## 2026-12-25 — The visitor can choose which of the two entrances the way begins at
Why: the developer asked for it. The nearer one stays the default; a chosen one is kept for the next stores and the other floor (?from=2), and works without JavaScript. Upstairs the same switch chooses between the two escalators (ASSUMPTION). From the far entrance the way is wider than a phone, so the map shows its beginning and then moves along it.
Rejected: asking for the entrance before showing any way.
Revisit when: the real building has another number of entrances.

## 2026-12-25 — On a phone the chosen store is a card over the bottom of the map
Why: the developer asked for it. It is "position: sticky", not "fixed": it keeps its place in the page, so nothing jumps, and it leaves together with the map. It opens only after a tap, so Dior, which is chosen at the start, does not cover the map. The map also lies above the falling snow.
Rejected: a full-screen dialog (it would hide the way).
Revisit when: a test on real phones shows that the card is in the way.

## 2026-12-25 — The LEGO promotion is off the site; the LEGO store stays
Why: the developer does not like its very bright picture among the promotions. It is gone from the demo data. In a database that already has it, scripts/hide-promotions.ts switches it off and deletes nothing, so it can come back. Without a promotion LEGO also leaves the home page carousel of stores; the catalogue and the map still show it. The section of store promotions now has three cards.
Rejected: deleting the record (it could not be undone).
Revisit when: the developer chooses a fourth store promotion.

## 2026-12-25 — The robot offers the Telegram bot first, with the address from the mall settings
Why: the developer wants visitors to move to Telegram. The button stands above the others and is the only dark one. Its address is read from the mall settings, as on the "about" page, so it is changed in one place; that is one more small question to the database per page, and Vercel keeps the pages. Inside Telegram the button is removed, because the visitor is already there.
Rejected: the address written in the template (it would be wrong after the bot changes).
Revisit when: the bot can open one store or promotion directly (Stage 5).

## 2026-12-25 — The dashed way keeps moving instead of stopping after three rounds
Why: the developer took the stop (after 3.6 seconds) for a fault. The movement also shows the direction to walk. A movement without an end needs a way to stop it (WCAG 2.2.2), so the pause button of the site stops it, and the map page keeps that button after the snow season. A visitor who asked the system for less movement sees a still line; a weak phone still gets three rounds. On this Mac it took about 7% of one processor core.
Rejected: a movement that starts again from time to time (it would look like a fault again).
Revisit when: a real phone becomes slow or warm on the map.

## 2026-12-25 — A robot in the corner of every page answers with ready buttons, without AI
Why: the developer liked the helper on the mohirdev platform and gave a picture of an own robot; from three versions they chose the one with the burgundy tie. It opens five links that already work: stores, promotions, the way to the cash machine and to the toilet, hours and address. That costs nothing and cannot give a wrong answer. It is a <details> element, so it opens without JavaScript. On a phone it steps aside while the zoom buttons of the map pass under it.
Rejected: a chat with an AI model (paid, needs a secret key, limits and checks; the PRD has no AI in the first version); a round button for phones (the developer chose the whole robot).
Revisit when: 1.0.0 is out and visitors ask things that the buttons do not answer.

## 2026-12-25 — The band around the map is thin and green, and the map opens with Dior (replaces the burgundy band and Chanel)
Why: the developer chose both after seeing them on the page. The band is 4 px in the green of the site (#0f5c4a), so the map, the buttons and the chosen store share one colour. The rest of "The map opens with Chanel chosen" stays as it was.
Rejected: burgundy (too heavy beside the light page).
Revisit when: Dior leaves the mall, or the admin wants to pick the store.

## 2026-12-25 — Only the band around the map is burgundy; the map itself is light (replaces "The map stands on burgundy")
Why: the developer meant the edge around the map, not its whole surface, and did not like the dark map. The inside is now the colour of the page (#f8f5ef), and the way is red again, which is clear on a light surface.
Rejected: burgundy also behind the parking and the legend at the bottom (again a large dark area).
Revisit when: the brand colours of the site change.

## 2026-12-25 — The promotions on the home page open with an event of the mall (now "Oilaviy dam olish kunlari")
Why: the developer saw the coffee promotion in the middle right after Starbucks in the stores above, and the two rows looked the same. The middle card is now the first promotion of the whole mall without a discount: an event has no store card, so it cannot repeat one. When this event ends, the next one takes its place by itself.
Rejected: naming this one promotion in the code (it ends on 18 January, and then the coffee could come back); moving it to the front of the list (the list stays in the order of the end date, and the first card has no neighbour on its left).
Revisit when: the admin panel can choose the promotion to show first.

## 2026-12-25 — The map opens with Chanel chosen
Why: the developer finds the empty "nothing chosen" card dull. With a store chosen, a visitor sees at once what the map does: the way, the pin and the details. The server does it when the address names no store and no room, so the home page gets it too. The address stays /map. After a wrong link nothing else is chosen, because another store would mislead.
Rejected: choosing it in the browser (the empty card would flash first, and nothing would show without JavaScript).
Revisit when: Chanel leaves the mall (the map then opens with nothing chosen), or the admin wants to pick the store.

## 2026-12-25 — The map stands on burgundy, and the way is gold instead of red
Why: the developer asked for a darker background and named burgundy. Four colours were compared on the real page. On burgundy (#6b2737) the white stores are clearest and it goes well with the emerald and gold of the site. The red way would not show on it, so the way, the pin and the edge of the chosen place are gold (#f2cf87).
Rejected: dark green (the chosen store is green too and gets lost); mocha brown (calm, but dull beside the photos); dusty rose (white text on it is hard to read).
Revisit when: the brand colours of the site change.

## 2026-12-25 — Service rooms can be chosen on the map like stores, with an address of their own (/map?floor=1&room=bank)
Why: the developer wants the way to a cash machine or a toilet too. A room gets the same way, pin and mark, and a small card with its name and floor. It has no hours and no phone: the rooms are invented, and invented contacts could mislead. The top row now has four stores between five rooms. An unknown room marks nothing and is not an error, because rooms are only in the drawing.
Rejected: rooms in the database (a new model and admin screens before the deadline).
Revisit when: the admin must change the rooms, or the client sends a real plan (OPEN_QUESTIONS #23).

## 2026-12-25 — Service rooms stand between the stores, in a building with two entrances (changes the 1600 x 1240 plan below)
Why: the developer wants a visitor to really need the map; with all rooms along one wall the stores were easy to find. The plan is 2000 x 1250 with 46 rooms, and every store has a room beside it. With one entrance a phone could not show the beginning and the end of a way together, so there are two entrances and two pairs of escalators; the way begins at the one in the same half. The numbers of the 28 store places did not change.
Rejected: a still wider plan with one entrance (on a phone the way would leave the screen).
Revisit when: the client sends a real plan (OPEN_QUESTIONS #23).

## 2026-12-25 — The home page shows the same map under the stores, taken from the map page when the visitor comes near
Why: the developer noticed that a visitor learns about the map only from the menu. The home page may be kept for a day, the map only for a minute, so the map is not written into the home page: public/js/home-map.js asks for it 500 px before it is on the screen. The first screen does not wait for it. Choosing a floor or a store works in place and does not change the address of the home page.
Rejected: drawing the map in the home page on the server (old places for up to a day, or a home page kept for a minute only and slower); a picture with a link (the developer asked for the same map).
Revisit when: the admin panel clears the kept pages on every change (Stage 4).

## 2026-12-25 — A wide building with 33 service rooms; a phone shows half of it and moves it sideways (changes "the map opens whole" and the seven rooms below)
Why: the developer wants the mall to feel larger and real. The plan is 1600 x 1240 instead of 1000 x 1390. On a phone it is 1.9 times wider than the screen, so names are larger than before; it opens at the chosen store. One finger moves it sideways, up and down still scrolls the page. The 28 store places keep their numbers and only moved in the drawing.
Rejected: the whole wide floor on a phone (stores would be 26 px high, too small for a finger).
Revisit when: the client sends a real plan (OPEN_QUESTIONS #23).

## 2026-12-25 — The way to a store is a dashed line with fixed corners, from the entrance or the escalators
Why: the developer asked for it. Every passage is straight, so three to five corners are enough; a test checks that no way crosses a store or a room. Upstairs the way starts at the escalators, where a visitor arrives.
Rejected: a path-finding algorithm (more code for the same lines); a distance in metres (the building is invented, so the number would be too).
Revisit when: a real plan has passages that turn.

## 2026-12-25 — The map shows invented service rooms, and a free place says "Tez orada" (soon)
Why: the developer asked for a gym, toilets and other rooms so that the map does not look like a demo. Seven rooms on each floor; the 28 store places keep their numbers, only their positions in the drawing moved. The rooms are part of the drawing, not of the database: they have no page, phone or hours. ASSUMPTION: the client has not sent a plan (OPEN_QUESTIONS #23).
Rejected: rooms as records in the database (a new model and admin screens before the deadline); taking store places for rooms (24 stores would not fit).
Revisit when: the client sends a real plan, or the admin must change the rooms.

## 2026-12-25 — The map page is kept for one minute only, not for a day
Why: the developer asked that the map must not show old data. A wrong place sends a shopper to the wrong end of the mall. After a minute Vercel asks our server again and the visitor waits for the new answer. A page about an unknown store is not kept at all.
Rejected: the one-day rule of the other pages (a store that moved could be shown in its old place); no keeping (each tap on a floor would cross the ocean again).
Revisit when: the admin panel clears the kept pages on every change (Stage 4): then the map can use the common rule.

## 2026-12-25 — The floor plan is numbers in one TypeScript file, and the map script is plain JavaScript (changes the map lines of the architecture)
Why: both floors have the same 14 places, so src/lib/floorPlan.ts holds the sizes once and one template draws both; tests can check that places do not overlap and are at least 44 px on a 360 px phone. The developer agreed to plain JavaScript on 2026-12-25: no build step. Panzoom is served from public/vendor, like GSAP.
Rejected: two hand-drawn SVG files (the same shapes twice, and tests would have to read drawings); TypeScript with esbuild for one file.
Revisit when: the client sends real floor plans with different shapes.

## 2026-12-25 — The map opens whole, with a pin, and does not zoom to the chosen store by itself (changes a task of Stage 3)
Why: the whole floor with readable names fits a 360 px screen, so the pin shows the way better than a close-up without its surroundings. Zoomed in, one finger moves the map instead of the page, so a visitor coming from the catalogue could not scroll past it.
Rejected: zooming to the store on opening.
Revisit when: a floor has so many stores that the names are too small.

## 2026-12-25 — The home carousel opens with chosen stores: BlackBerry, Starbucks (middle), Gucci
Why: the order came from the promotions, and the new LEGO promotion put its very bright picture in the middle of the opening screen. The developer chose the calm pictures. LEGO stays in the carousel, as the last card.
Rejected: a new picture for LEGO (its page and promotion are fine with it); hiding LEGO (it has a promotion).
Revisit when: the admin panel is built (Stage 4): the order could be a setting there.

## 2026-12-25 — Ten demo promotions, eight of them active, and two sizes of each promotion photo
Why: the developer keeps two cards in a row and wants more promotions; four in each section fill the rows. The 640 px photos were soft at 680 px wide, so windows from 60rem get a copy of up to 1280 px; phones keep the small file, so the bot does not get slower. The new cards use pictures the project already had. The home carousel shows eight promotions instead of four.
Rejected: three cards in a row (a gap on the right with two or four promotions); one large file for everybody (three to four times more data on a phone).
Revisit when: the admin uploads own promotion pictures (Stage 4): they have only one size.

## 2026-12-25 — Pages are up to 88rem wide on large screens (on trial, not released)
Why: at 70rem a third of a 1665 px window stayed empty, and the developer asked for less empty space. At 88rem the content fills about 83% of it. Windows under 80rem and phones do not change.
Rejected: the whole window (cards grow too big on very wide monitors); a banner from edge to edge (it pushes the stores down).
Revisit when: the developer has seen it on a real wide screen.

## 2026-12-24 — No winter hat on the home title (supersedes the hat in the two title decisions below)
Why: the developer asked to take it off after seeing it live. The title is calmer; the snow and the frost already give the season.
Rejected: hiding it in CSS (the picture would still be downloaded).
Revisit when: the developer wants it back; it is in git (v0.2.6).

## 2026-12-24 — Kept pages may be shown for a day while a new one is fetched (supersedes the ten minutes below)
Why: the bot is opened rarely, so after ten minutes the next visitor waited for the sleeping server again. The developer chose "Reliz: 1 kunlik kesh" on 2026-12-24. The price: after a long pause the first visitor may see a page up to a day old, for example a promotion that has just ended; the next one sees the new page.
Rejected: ten minutes (the slow opening would stay for most visits).
Revisit when: the admin panel is built (Stage 4): saving a change must clear the kept pages.

## 2026-12-24 — Vercel keeps shopper pages for a minute (supersedes "no cache" for these pages)
Why: the bot opened slowly on a real phone. The server and the database are in Washington, so each page made the trip from Tashkent and back, and after a quiet time the server first had to wake up (about 3 seconds). The developer chose "Ha, 1 daqiqa kesh" on 2026-12-24. For 60 seconds the server near the visitor answers by itself; for 10 more minutes it still answers at once with the kept page and fetches a new one behind the scenes. Searches by text, errors, /api, /bot and /health are never kept. A release clears everything.
Rejected: a longer time (a change by the admin would be seen later; it needs the developer's choice); a paid server that never sleeps; moving server and database to Frankfurt (a new Atlas cluster and moving the data; still possible later).
Revisit when: the admin panel is built (Stage 4): saving a change can clear the kept pages; or pages are still slow on a real phone.

## 2026-12-24 — The styles are inside the page, and pictures stay WebP
Why: on a slow phone the page waited for one more file before it could draw anything. The style text is 6 KB compressed. A stand-in font with the width of Cormorant keeps the headings in place until Cormorant arrives.
Rejected: AVIF pictures (40% smaller, but the leather of the Gucci bag lost its grain; at a quality where it did not, almost nothing was saved); a smaller animated banner picture (it is downloaded after the page is ready, so it does not slow the start, and it would look worse).
Revisit when: Stage 5 adds a content security policy: the style element needs its hash there.

## 2026-12-24 — The frost frames the whole banner, with shorter branches (supersedes the corners of the green panel only)
Why: asked for after the first version was seen on localhost: frost also on the video side, and shorter branches. It lies over the video and under the text and the pause button.
Rejected: frost only around the text (the video side looked unfinished next to it).
Revisit when: the holidays are over.

## 2026-12-24 — Discounts keep the plain badge (supersedes the hanging tag of 2026-12-24)
Why: the developer saw the hanging tag on localhost and wants the promotion and discount marks as they were in 0.2.4. The tag was never released.
Rejected: another new shape (nobody asked for one).
Revisit when: the developer asks for a new mark.

## 2026-12-24 — 24 demo stores and 14 zones on each floor (supersedes the 12 stores of 2026-12-20)
Why: with 12 stores the map in Stage 3 would look empty to the client. The developer chose 24: 4 in each category, 12 on each floor, and zones 07 and 14 free on both floors for the "add a store" test. Old zone IDs and stores do not move. `scripts/more-stores.ts` brings an existing database to this state in one transaction and changes nothing on a second run.
Rejected: a third floor (one more plan to draw, and two floors are enough to show switching); running the seed on the live database (it never changes an existing floor, so the new zones would be missing).
Revisit when: the client gives the real number of stores.

## 2026-12-24 — A hanging tag marks a store with a promotion
Why: the developer asked for a label like a real shop tag. It shows the percentage, or "Aksiya" when there is none, and replaces the round badge on store cards. It swings once and stays still with reduced motion or after pause. Promotion cards keep the round badge: the whole card is about the promotion there.
Rejected: an endless swing (WCAG 2.2.2, and it distracts from the stores).
Revisit when: most stores have a promotion, because then the tag no longer stands out.

## 2026-12-24 — Frost branches in the corners of the home banner
Why: the developer asked for a frozen effect like the winter icon of the 1Fit app and then supplied a picture of the look they want. Only the frost is cut out of that picture, so the title, the text and the search stay real text. It belongs to the SNOW switch in src/app.ts, like the snow and the hat.
Rejected: a pattern drawn by a script (first try, it covered more of the edges); the whole picture as the banner (its text could not be translated or read by a screen reader).
Revisit when: the holidays are over.

## 2026-12-24 — Home title in off-white with a photographic hat; close-up pictures for the stores
Why: the developer changed the gold title below after seeing it: plain #fbf8f1, no second line (it stays in the h1 for screen readers and search engines), and a real-looking hat instead of the drawn one. Small cards show one product better than a whole shop. Pictures keep their file names, so their addresses now carry the release (?v=...): otherwise browsers would show the old ones for a day.
Rejected: new file names for the pictures (the live database would need another update).
Revisit when: the holidays are over (SNOW in src/app.ts removes the hat too).

## 2026-12-24 — The site tells Telegram "ready" itself, without Telegram's script
Why: Telegram covers a Mini App with its loading picture until the page sends web_app_ready or until every file is downloaded. We never sent it. On a phone profile with slow 4G the page could be shown after 1.0-1.3 s, but the last file came after 2.9-4.1 s (local measurement, 2026-12-24).
Rejected: telegram-web-app.js now (27 KB from another server before the page may be shown; Stage 4 needs it for theme and buttons and can load it later).
Revisit when: Stage 4 adds telegram-web-app.js, which sends the same event.

## 2026-12-24 — Browsers keep static files; pages are still never cached
Why: every visit asked again about each file. Styles, fonts and vendor files are kept for a year (the address of the style file has the commit in it; a changed font or vendor file needs a new name), pictures and videos for a day. Data still comes from the database on each visit, so the "no cache" decision stays.
Rejected: a long life for our scripts: they import each other without a version, so old and new ones could mix.
Revisit when: pictures are uploaded by the admin (they get their own addresses).

## 2026-12-24 — Home title: gold capitals under two arches, with a winter hat on trial
Why: the developer chose variant 3 of the drawn titles and asked to try the hat. The hat goes away with the snow (SNOW in src/app.ts) and is its own commit.
Rejected: a picture of the title (search engines and screen readers could not read it, and it would not be sharp on every screen).
Revisit when: the holidays are over.

## 2026-12-24 — Header menu in Cormorant, centred, with a small brass arch under the current page
Why: the developer chose it from three drawn options; the arch repeats the logo. The menu got a first item, "Asosiy" / "Главная". Between 640 and 768 px that item is hidden, because four Uzbek labels ran into the logo there, and the logo leads home too.
Rejected: smaller letters for that width (hard to read in a serif).
Revisit when: the menu gets a fifth item.

## 2026-12-24 — Logo: two thin round arches on a brass line, with "Savdo markazi" under the name
Why: the developer chose this one ("1 chisi yoqdi") from three drawn options. It replaces the thin-and-thick version below. The browser tab has its own file with thicker lines, because the thin ones disappear at 16 px.
Rejected: a round sign with a serif M; a one-line monogram; the thin-and-thick arches.
Revisit when: the sign is needed in print or as the bot's picture (BotFather, by hand).

## 2026-12-24 — The logo keeps its two arches, now with thin and thick lines, beside a spaced serif name
Why: the developer asked for a more elegant but still minimal M and a designed name next to it. The two arches (like the doors of a mall) stay, so the sign is still recognised, and it is readable at 16 px in a browser tab. The name uses the Cormorant file that the page already loads.
Rejected: a capital M or small m taken from the serif font (a letter that any site could have); thin lines of one width (too faint at 16 px).
Revisit when: the developer has looked at it. The bot picture in Telegram, if it shows the old sign, is changed by hand in BotFather.

## 2026-12-24 — Headings and store names use Cormorant, a serif; other text stays Manrope (on trial)
Why: the developer asked to try another font, lettering and colours for the stores, and their reference design has such a serif. Two own files, one weight, only the needed letters: 16 KB Latin and 11 KB Cyrillic. Store names are deep emerald; category and floor are small spaced capitals in walnut (#7a4f2e, contrast check passed).
Rejected: Google's font server (one more connection, and visitors' addresses go to a third party); the serif for all text (hard to read when small).
Revisit when: the developer has looked at it, or store names need letters such as ş and ğ, which this file does not have.

## 2026-12-24 — Falling snow is our own small canvas script on every page
Why: the developer asked for snow. One canvas draws at most 80 flakes 30 times a second and needs no library. Taps go through it. It obeys the same rules as the other movement (pause button, reduced motion, weak phone, data saving), so every page now has the pause button in its header. One constant, SNOW in src/app.ts, turns it off after the winter.
Rejected: a snow library (more to download for 100 lines of code); one HTML element per flake (the browser moves dozens of layers); switching off by date (a hidden rule that surprises in February).
Revisit when: the winter ends, or a real phone gets hot or slow with it.

## 2026-12-24 — The demo stores carry real brand names and photo-like AI pictures
Why: the developer found the storefront pictures cartoon-like and asked for an elegant look and for well-known names (Saber, Gucci, Tom Ford, Adidas, Nike, Safia, BlackBerry, Starbucks). Four names were added to fill the 12 places: Max Mara, Mothercare, Dior, Chanel. The pictures were made with AI in one style, without logos, with the emerald of the site in them. The footer and the about text say that the brands are only an example. Supersedes "Store pictures are lit storefronts, not isometric rooms".
Rejected: brand logos (trademarks); free Unsplash photos (each one has another light and style); new store records (the old ones keep their id, so promotions stay attached).
Revisit when: the site is used for a real mall, or a brand owner objects.

## 2026-12-24 — A script renames the stores in the database, slug included, in one transaction
Why: names, texts and picture addresses live in the database, and the seed never changes an existing record. scripts/demo-brands.ts makes and checks a backup first, changes everything or nothing, and a second run changes nothing (rehearsed on a local copy of 0.2.3 data: 14 changes, then 0).
Rejected: editing by hand in Atlas (no test, easy to miss a field); redirects from the old store addresses (the site is a few days old, the bot opens the home page).
Revisit when: the admin panel can edit stores (Stage 4).

## 2026-12-24 — The banner video keeps the mall footage with real brand signs
Why: the developer says the footage was made with AI and accepts it for a demo project ("bu demo loyiha bo'lgani uchun muammo bo'lmaydi").
Rejected: free-licence footage without brand signs (the assistant's advice: signs such as BOSS or PINKO can suggest that these shops are in Mohir Mall).
Revisit when: the site is used for a real mall, or a brand owner objects.

## 2026-12-24 — If a video may not start by itself, the banner shows an animated WebP
Why: WebKit with Low Power Mode on refused the silent video even in a view that allows autoplay (measured on the developer's Mac: NotAllowedError, 0 seconds played). An image needs no permission. 640 px, 12 frames a second, 1.9 MB, downloaded only after a refusal or a broken video.
Rejected: a slow CSS zoom of the still picture (no weight, but it is not our moving camera); the animated picture for everyone (heavier than the video and less sharp).
Revisit when: the banner video changes (the WebP has to be made from it again), or real phones are slow with it.

## 2026-12-24 — One real phone number and street address for the mall and all demo stores
Why: the developer asked for +998 55 500 05 07 and Maxtumquli ko'chasi, 112 instead of the invented contacts. Written once in scripts/seed-data.ts (PHONE).
Rejected: keeping the invented +998 90 000 00 xx numbers (nobody can call them), and showing the number only for the mall (the request said phone numbers, in the plural).
Revisit when: the owner of the number does not want calls from a public site, or a store gets its own number in the admin panel.

## 2026-12-23 — Movement: GSAP for entrances, CSS for hover, native scrolling for carousels
Why: the developer asked for a more premium, interactive site (entrances, hover, a carousel with the centre card large, later live 3D) that stays fast on weak phones. GSAP is one file (28 KB compressed) served from our site, only on the home page and the catalogue. CSS transforms and scroll snapping cost almost nothing and work without a script. Mobile Lighthouse, localhost: home 99 to 98, catalogue 100 to 98; accessibility stays 100. Movement is off with reduced motion, on a weak phone and in data saving mode; one button pauses all of it. Supersedes "no sliders" and "no video" in "The design is done inside Stage 2" and the rejection of three.js in "Pre-rendered isometric 3D pictures": three.js is allowed later, loaded only where a model is shown, with the picture as the fallback.
Rejected: a carousel library (the browser already swipes and snaps); ScrollTrigger (18 KB more; IntersectionObserver does the same here); three.js on every page (no model is shown yet); the video of tcmall.uz (20 MB, and it belongs to that mall).
Revisit when: the 3D model goes on the site, or Performance on the live site falls below 80.

## 2026-12-23 — Store pictures are lit storefronts, not isometric rooms
Why: the developer found the isometric catalogue dull. All 12 rooms had the same angle and shape, and the goods were too small to recognise on a card. The storefronts fill the card, show the goods large, and mobile Lighthouse for the catalogue stays at 100 (448 KiB instead of 371 KiB). Supersedes the picture style in "Pre-rendered isometric 3D pictures replace the store and building photos"; the rest of that entry stands.
Rejected: the same isometric pictures on a dark background in three columns (faster, but the rooms still look alike).
Revisit when: an admin adds real stores with their own photos (Stage 4).

## 2026-12-23 — Pre-rendered isometric 3D pictures replace the store and building photos
Why: the developer wants an own 3D look and approved the concept ("Ajoyib! davom et."). A finished picture weighs about as much as the photo it replaces and needs no script, so search, no-JavaScript use and the Mini App stay as they are. Release 0.2.0 gets the building and one picture per store.
Rejected: live 3D models (three.js: more script and work for the phone, no gain in finding a store); front and interior views in 0.2.0 (the map, admin panel and bot are mandatory and come first); store numbers on the signs (an admin can move a store later). Photos of the real malls used as references are not in the repo.
Revisit when: the mandatory stages are done and there is time for three views per store.

## 2026-12-23 — The design is done inside Stage 2, first the home page and the catalogue
Why: The developer approved the design plan. The map, admin panel and Mini App reuse these styles, so doing them first avoids restyling later. Target for the release: 24 December 12:00; decoration that is not ready moves to Stage 6.
Rejected: A separate design stage (Stages 3 to 5 hold the mandatory work and we are about a day behind); video, sliders, a CSS framework, a ticking countdown.
Revisit when: The design work is not finished by 24 December 12:00.

## 2026-12-23 — A store card shows the store's current promotion, whether or not the query matches it
Why: We have no product list, so the system cannot know that a scarf itself is discounted. It can only say what promotion the store has now. If a store has several, the one that ends first is shown.
Rejected: Showing it only when the title contains the query (a shopper who searches the store by name would miss it).
Revisit when: Products are added (P1).

## 2026-12-23 — Promotions get an optional discountPercent field
Why: The badge needs a number, and "second pair at half price" has no single honest percentage, so the field may stay empty.
Rejected: Reading the number out of the title: two languages, and "up to 30%" would become "−30%".
Revisit when: The client wants fixed prices or amounts instead of percentages.

## 2026-12-23 — The 0.2.0 release is on hold until the developer approves a design plan
Why: The developer likes the layout and the menu, but finds the look too plain for a real mall. The live site keeps running 0.1.0 meanwhile.
Rejected: Releasing now and improving the design in a later version.
Revisit when: The developer approves the plan, or the 2026-12-27 deadline is at risk.

## 2026-12-23 — Category name search stays and the search limit stays at 60 a minute (closes OPEN_QUESTIONS #19 and #20)
Why: The developer tried the pages locally and confirmed both. This confirms the category tier entry of the same day, which was waiting for an answer.
Rejected: 300 searches a minute, proposed by the AI because shoppers on one Wi-Fi share an address.
Revisit when: Shoppers on a shared network get "too many requests" answers.

## 2026-12-23 — Independent review of the public pages and search: fixes, and a second, looser limit of 300 visits a minute
Why: A fresh agent that saw only the code (AGENTS.md section 7) found one high, one medium and three low problems. Fixed, each with a test: a path of 14,000 slashes kept the server busy for about 0.5 s (a quadratic regular expression); only text search was limited although other pages cost the database about the same, so every address now gets 300 visits a minute, counted in memory; an error from a static file crashed the error page; a database lost after connecting gave a slow 500 instead of 503. Mall links are now checked in the model. It found no XSS, injection, open redirect or leaked field.
Rejected: A shared MongoDB counter for page visits (one more database write for each view); security headers now (`helmet` with a CSP stays in Stage 5, where the Telegram and Blob addresses are known).
Revisit when: Real traffic shows shared addresses reaching a limit (OPEN_QUESTIONS #19), or pages are cached.

## 2026-12-23 — When the shared rate limit counter fails, each server counts in its own memory
Why: Refusing every search because a counter failed would hurt real shoppers, and letting everything through would remove the protection exactly when the database is in trouble. Memory counting is weaker (each Vercel copy counts alone) but still stops one busy visitor. When the whole database is down the request ends with 503 before it is counted. Each failure is logged. The API and the catalogue text search share one counter of 60 per minute; browsing without a text is not counted.
Rejected: Failing closed (429 or 503 for everyone); failing open without any limit; an in-memory limiter only (weak on serverless).
Revisit when: The log shows the fallback in use, or the login limit is built (Stage 4), where failing closed may be the better choice.

## 2026-12-23 — Rate limit keys are hashes of the address and expire with the window
Why: The counter only needs to recognise the same visitor for one minute. The SHA-256 key keeps addresses out of the collection and out of backups at a glance, and a TTL index deletes it. This is not anonymity: all IPv4 addresses can be tried against a hash. An IPv6 visitor usually owns a whole /64 network, so it counts as one visitor.
Rejected: Storing the raw address; a keyed hash (one more secret to manage for data that lives about a minute).
Revisit when: Counters must live longer than minutes.

## 2026-12-23 — Live search is one plain JavaScript file without a build step (changes the esbuild line of the architecture)
Why: The script is about 70 lines and uses only browser features. Vercel serves `public/` as it is, so there is no build output that can be outdated. The developer was told about this change in the Stage 2 plan before the work started.
Rejected: TypeScript with esbuild for one file (a new build step for Vercel and CI).
Revisit when: The map needs the `@panzoom/panzoom` package (Stage 3).

## 2026-12-23 — Invalid catalogue filters are ignored; canonical links come only from `PUBLIC_BASE_URL`
Why: A shopper with a damaged or hand-edited link should still see the catalogue, and the form shows which filters really apply. A repeated parameter arrives as a list, so it counts as invalid. The Host header is written by the visitor, so it is never used to build addresses for search engines.
Rejected: A 400 page for a bad filter; `req.host` as the base of canonical links.
Revisit when: Another client uses the same parameters and needs to be told about its mistakes (`/api/search`).

## 2026-12-23 — Search also matches the category name, as the last of five tiers (narrows the tier entry of the same day)
Why: "kiyim" and "обувь" found nothing, although shoppers think in product groups. Order: full name, name or word start, inside the name, keyword, category. The name is read from the category at query time, so renaming a category can never leave outdated search data. Proposed by the AI; the developer has not confirmed it yet, so it is one separate commit that can be reverted alone.
Rejected: Copying the category name into `searchText` (every rename would need a reindex of its stores).
Revisit when: The developer prefers names and keywords only, or broad words return too many stores.

## 2026-12-23 — Demo promotions are found by a fixed `_id`, with dates relative to the seed day
Why: Promotions have no slug, and an admin may edit the title, so neither can prove that a record already exists. A fixed `_id` needs no extra field and is unique by itself: the second seed run on the dev database added 0 records. The active demo promotions end 20 to 30 days after the seed day, so seeded on 2026-12-23 they stay visible past 2027-01-10.
Rejected: Matching by title (an edited promotion would be added again); an extra `seedKey` field used only by demo data; fixed calendar dates (a later seed would create only expired promotions).
Revisit when: The demo must stay live longer than about three weeks after seeding.

## 2026-12-23 — Search compares text in server memory; a name match outranks a keyword match
Why: The three tiers cannot be expressed as one simple MongoDB query, and with 12 stores loading the filtered list is cheap. The shopper's text never enters a database query, so it cannot act as a regular expression or an operator. ARCHITECTURE 5.1 defines tiers for names only, so a keyword match always goes to the third tier: a store called "Şarf uyi" comes before a store that only has the keyword "sharf". An empty query lists all stores that pass the filters, because the catalog page needs that.
Rejected: `$regex` with escaping (one forgotten escape is a security hole); Atlas Search (another service to set up for 12 stores).
Revisit when: The mall has several hundred stores, or search shows up as slow.

## 2026-12-22 — Stage 1 release choices: one trusted proxy on Vercel, local restore test, no build script
Why: On the live site the visitor address equals Vercel's x-real-ip and a forged X-Forwarded-For is ignored. The database users only have readWrite on their own database, so the restore test used a throwaway local server and left Atlas unchanged (8 collections identical). Vercel compiles the TypeScript itself and `npm run typecheck` runs in CI, so the `build` script listed in STAGES.md is not needed.
Rejected: A temporary Atlas database (needs wider rights); `trust proxy: true` (accepts forged entries elsewhere); a `build` script (would add an untested Vercel build step).
Revisit when: A CDN or another proxy is put in front of Vercel, or frontend code needs bundling (Stage 3 map).

## 2026-12-22 — No rate limit on /bot/webhook beyond the secret check (exception to AGENTS.md section 7)
Why: Independent review on 2026-12-22 (a fresh agent, code only) found no blocker. A request without the 32+ character secret is rejected before the body is read, so a stranger costs one hash comparison; an in-memory limiter is weak on serverless. The other three findings (unbounded init retry, token could reach the local terminal, slow reply causing a resend) were fixed.
Rejected: In-memory limiter; a MongoDB limiter on every Telegram message.
Revisit when: Stage 6 review, or unwanted traffic appears in the logs (then a Vercel Firewall rule).

## 2026-12-22 — Release gate proven: Vercel Deployment Checks hold production until the GitHub "test" check passes
Why: Drill on the live project. Baseline `25fde90` was live. `f7e0023` (one test failing on purpose): GitHub Actions failed, Vercel reported "Checks for Deployment have failed", and `/health` kept returning `25fde90` in 16 requests over about four minutes. After `git revert` (`35e1fad`) CI passed and `/health` returned `35e1fad`.
Rejected: The fallback (manual promotion) — not needed.
Revisit when: The workflow or job name `test` changes (the check must be selected again in Vercel), or the project settings change.

## 2026-12-22 — The 0.0.0.0/0 Atlas entry is temporary and expires after one week (narrows the 2026-12-20 network entry)
Why: The developer added it with a one-week lifetime, so it ends around 2026-12-29. The live site loses the database when it expires.
Rejected: A permanent entry for now.
Revisit when: Before 2026-12-29, or earlier if the project has to stay live for review after the 2026-12-27 deadline.

## 2026-12-21 — Atlas Free transactions verified; "change + journal in one transaction" stays
Why: `npm run check:transaction` on the developer's cluster (2026-12-21): both writes saved together, and a deliberately failing journal write rolled the store change back.
Rejected: The fallback (write the journal first and mark the change as pending).
Revisit when: The check fails after a cluster or tier change.

## 2026-12-21 — Atlas and Vercel stay in US East (N. Virginia)
Why: The developer's choice. The Atlas Free cluster was created in AWS US_EAST_1 and Vercel functions run in `iad1` (Washington, D.C.) by default, so server and database are next to each other. `vercel.json` will set `iad1` explicitly at the deploy step.
Rejected: Frankfurt for both (closer to users in Tashkent, so likely faster pages) — the developer prefers to keep the existing cluster.
Revisit when: Pages feel slow from Uzbekistan in real-phone testing.

## 2026-12-21 — Node 24 with express-handlebars 9.x instead of the latest 10.x
Why: npm metadata (checked 2026-12-21): express-handlebars 10.0.x requires Node >= 26.14, version 9.0.6 requires >= 22.23.5. The developer's computer runs Node 24.10, and `package.json` pins `24.x` so local, CI and Vercel use the same major version.
Rejected: Moving the whole project to Node 26 for one template library.
Revisit when: The project moves to Node 26 or 9.x stops getting fixes.

## 2026-12-20 — Independent security review before each risky feature goes live
Why: The developer asked that every security-relevant feature (webhook, login/CSRF, upload, public search/bot endpoints) gets a short independent review before it is exposed to the internet, not only at the end. Stage 6 keeps a final overall review. Matches AGENTS.md section 7.
Rejected: One review only at Stage 6 (a flaw would already be live for days).
Revisit when: A review slows a stage so much that the deadline is at risk; then shrink its scope, never skip it for auth and webhook.

## 2026-12-20 — Release gate fallback, transaction test on day 1, health semantics, ranking tiers, strict Origin and real image decode
Why: Second independent audit found docs implied a failing test keeps the old site live; this is only true if Deployment Checks really hold production, so Stage 1 proves it (failing test, compare Vercel commit ID with `/health` `commit`), with a fallback of manual promotion after green CI. Atlas Free transactions are the base of "change + audit in one step", so they are tested on day 1, not on day 4. `/health` returns 503 when the DB is down so monitors see it. Search ranks in tiers (full name, name/word start, contains), exact before normalised in each tier ("Nur" before "Nuron"). Login accepts only a strict Origin; upload is decoded with `sharp` instead of trusting magic bytes.
Rejected: Trusting Deployment Checks without a proof; testing transactions at Stage 4; a single flat ranking; CSRF token on login (one admin account); magic-bytes-only upload.
Revisit when: Deployment Checks are unavailable on Hobby; Atlas transactions fail; `sharp` causes a deploy problem (then pick from demo images).

## 2026-12-20 — Bot stores chat ID, language and last-activity time only; deleted automatically after 180 days without activity, on request (`/delete`), or when the user blocks the bot (supersedes the retention wording of the bot-language note in the first architecture draft)
Why: The developer approved the proposal on 2026-12-20 and added the last-activity field and the on-request deletion. Remembering the language is a convenience, so the data is kept minimal: no name, phone or message text, and none of it is written to logs. `lastActiveAt` carries a MongoDB TTL index of 180 days (the TTL job deletes with a short delay, which is enough here) and is updated at most once per 24 hours so that it does not use up the Atlas Free limit of 100 operations per second. Bot handlers still only read the content collections; they write only to `botChats`, and every such write is safe to repeat, so storing `update_id` stays unnecessary. Hosting and Telegram keep their own technical logs; we do not put personal data into ours.
Rejected: Storing nothing and asking for the language every time — poor experience. Keeping records for ever — no reason to hold data we do not need. Updating `lastActiveAt` on every message — needless writes.
Revisit when: The bot stores more (tenant cabinet, notifications), then a privacy policy and a longer review are needed.

## 2026-12-20 — Developer confirmed: floors are limited to the two ready-made ones in the MVP; creating a new floor is postponed to a later version (confirms the floors-and-zones decision of the same day)
Why: Developer's answer on 2026-12-20 to OPEN_QUESTIONS #18. A floor plan is a drawing, and building a safe upload and zone editor does not fit seven days. The limit is written in the PRD (F11, out of scope, TZ differences) and in docs/ARCHITECTURE.md 3.4, so the final report states it openly.
Rejected: Admin-created floors with SVG upload — risk and time.
Revisit when: The client needs to add floors without a developer.

## 2026-12-20 — Developer's note on Vercel Deployment Checks: available for projects connected to GitHub; Stage 1 verifies it on the real project (confirms the release-order decision of the same day)
Why: The developer read in Vercel's official information that Deployment Checks work for every project connected to GitHub; the documentation page I read states no plan limits either way. So the plan relies on them, and Stage 1 proves it with a deliberately failing test before the first release. The fallback (typecheck and database-free unit tests in the build command, integration tests in GitHub Actions) stays written down in case it does not work.
Rejected: Assuming it works without a check — a release gate that is not proven is not a gate.
Revisit when: The Stage 1 check fails on Hobby.

## 2026-12-20 — Release order: tag a version only after the live deploy of that exact commit passes its checks; GitHub Actions runs the full tests and Vercel Deployment Checks hold production until they pass (supersedes the "build command runs the tests" entry)
Why: An independent audit pointed out that a tag made before the deploy cannot prove the live site works, and that full integration tests may not run inside the Vercel build (mongodb-memory-server downloads a MongoDB binary on first use). Vercel Deployment Checks can hold a production deployment until a required GitHub check passes (vercel.com/docs/deployment-checks, checked 2026-12-20); the docs do not state plan limits, so Stage 1 verifies it on Hobby. Fallback if Hobby lacks it: the build command runs typecheck and the database-free unit tests, integration tests run in GitHub Actions, and the tag is made only after a green run. Order: version and changelog, tests and docs, developer approval, push, deploy, live check of `/health` version, tag the same commit.
Rejected: Tagging before deploy — the tag may point to a broken release. Running integration tests only in the Vercel build — needs a database binary download in a clean environment.
Revisit when: Deployment Checks are unavailable on Hobby (use the fallback) or a second developer joins.

## 2026-12-20 — Promotion end is stored as the start of the next Tashkent day and compared with `now < endsAt` (supersedes the "23:59:59" promotion entry)
Why: Audit finding, confirmed by arithmetic: a `now <= 23:59:59.000` rule hides the last 999 ms and mixes inclusive and exclusive ends. With `endsAt` = 00:00 Tashkent of the day after the end date (19:00 UTC the day before) the rule is `startsAt <= now < endsAt`, and the table in docs/ARCHITECTURE.md 3.6 gives the test cases. Dates are computed in `Asia/Tashkent` and stored in UTC; a form with an end date before the start date is rejected.
Rejected: Inclusive 23:59:59.999 — easy to get wrong in tests. Plain dates without a zone — the promotion would end at 05:00 Tashkent.
Revisit when: The client wants promotions that end at a specific hour.

## 2026-12-20 — Floors and zones come from the repository (SVG and stable zone IDs); the admin edits names and labels and assigns stores to free zones; adding or deleting a floor is not an admin feature in the MVP
Why: F11 asked for floor management, but a floor plan is a drawing; the admin form cannot create one and a floor model without a plan would break the map. Audit option "a floor from a template" was rejected because both templates are already used, so the function would do nothing. Zone IDs (`z-1-01`…`z-2-07`, 14 zones for 12 stores) are fixed on day 1 so seed data, the SVG and the map tests agree. The PRD narrows F11 openly and lists this in the TZ differences; the developer must confirm (OPEN_QUESTIONS #18).
Rejected: Full floor CRUD with SVG upload — XSS and file-path risk and 1–2 extra days. Leaving F11 unchanged on paper — would claim a feature that is not built.
Revisit when: The client needs to add floors without a developer.

## 2026-12-20 — One active store per zone is enforced by a partial unique index on { floorId, zoneId } where isActive is true
Why: Audit finding: an application-level "is the zone free?" check lets two simultaneous requests both pass. A partial unique index (mongodb.com/docs/manual/core/index-partial/) lets the database accept one and reject the other with "this place is taken"; reactivating a store follows the same rule. Test: two parallel requests, one succeeds.
Rejected: Only a code check — has a race condition. A full unique index — would block deactivated stores from keeping their old zone.
Revisit when: A zone may hold several stores (kiosks).

## 2026-12-20 — Every admin change and its audit record are written in one MongoDB transaction; sign-in is granted only after its audit record is written
Why: Audit finding: two sequential writes can leave a change with no log if the connection drops between them. The audit log is a TZ acceptance criterion. Atlas Free clusters are 3-node replica sets (mongodb.com/docs/atlas/reference/free-shared-limitations/, checked 2026-12-20), so transactions work; tests must use `MongoMemoryReplSet` because a single test server cannot run transactions. Uploading an image and any Telegram message stay outside the transaction; a newly uploaded file is deleted if the transaction fails.
Rejected: Two sequential writes — can lose a log entry. Logging after the response — same problem.
Revisit when: Transactions prove unreliable on Atlas Free in the Stage 1 check (then write the audit record first and mark the change as pending).

## 2026-12-20 — No in-memory cache in the MVP (supersedes the 60-second cache idea in the first architecture draft)
Why: Audit finding, accepted: Vercel can run several instances and clearing one instance's cache does not clear the others, so one admin edit could show up at different times on the site, bot and Mini App, against F12. The data is 12 stores and a few collections; Atlas Free allows 100 operations per second and 500 connections, which is enough for about 10 testers.
Rejected: 60-second cache — stale data across instances. A shared cache service — another service for no need.
Revisit when: Read load approaches the Atlas limit; then add a short cache with an explicit invalidation plan.

## 2026-12-20 — Map zoom library: @panzoom/panzoom instead of svg-pan-zoom (supersedes the library in the MVP stack entry)
Why: The map must pinch-zoom on a phone. The @panzoom/panzoom README states touch gestures including pinch zoom, SVG support, MIT licence and about 3.7 kB (github.com/timmywil/panzoom, checked 2026-12-20). The svg-pan-zoom README shows pinch only as a custom Hammer.js example (github.com/bumbu/svg-pan-zoom). Stage 3 starts by testing it on a real phone with a plain SVG.
Rejected: svg-pan-zoom + Hammer.js — two libraries for one feature. Leaflet CRS.Simple — a map engine we do not need.
Revisit when: The phone test in Stage 3 fails; then try svg-pan-zoom with Hammer.js.

## 2026-12-20 — Atlas network access allows 0.0.0.0/0 for the free demo, with compensating controls
Why: Vercel's outgoing IP addresses change and Vercel does not publish a range; fixed addresses (Static IPs) exist only on Pro and Enterprise at $100/month per project (vercel.com/docs/networking/static-ips, checked 2026-12-20), and MongoDB's own Vercel integration adds 0.0.0.0/0 for the same reason (mongodb.com/docs/atlas/reference/partner-integrations/vercel). Controls: a separate Atlas project holding only demo data, a database user with `readWrite` on the app database only (not `readWriteAnyDatabase`), a random password of 32+ characters kept in environment variables, TLS. The audit asked not to open the database to everyone; that is right in principle, and here the free tier leaves no free alternative.
Rejected: Opening 0.0.0.0/0 with a broad admin user — larger damage if a secret leaks. Paying for Static IPs — outside a zero-cost demo.
Revisit when: The portal serves a real mall or holds real data: then Static IPs or another host.

## 2026-12-20 — Mini App uses no user identity in the MVP; if sign-in or personal actions are added, `initData` is verified on the server first
Why: The catalog, map and promotions are public, so nothing in the Mini App needs to know who the user is. The first architecture draft deferred `initData` while the PRD required it; the audit caught the conflict. `initDataUnsafe` can be forged (core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app), so no right is ever granted from a Telegram name or ID.
Rejected: Verifying `initData` now — code with no feature behind it. Trusting `initDataUnsafe` — forgeable.
Revisit when: Tenant cabinet or analytics by user (P1) is built.

## 2026-12-20 — Admin sessions: JWT cookie plus a per-admin `sessionVersion`, checked on every request; login CSRF is covered by the Origin check only
Why: Audit finding: an 8-hour JWT stays valid after logout unless the server remembers something. `sessionVersion` in the admin record is raised on logout and checked on each request, so old cookies stop working at once, and a deactivated admin is cut off too. The sign-in form carries no CSRF token: a login-CSRF attacker could only sign the victim into the attacker's own account, and this project has one admin account, so the `Origin` check is enough. Other admin forms use a token bound to the session (a token from another session returns 403).
Rejected: Denylist of token IDs — a collection and cleanup for the same effect. A pre-login token — complexity with no benefit here.
Revisit when: More admin accounts or roles exist.

## 2026-12-20 — Mongoose `sanitizeFilter` is not enabled globally; query values are checked with zod and filters are built on the server
Why: The audit suggested testing with it. Mongoose's documentation says it wraps nested objects whose keys start with `$` in `$eq` (mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.sanitizeFilter(), checked 2026-12-20); by that rule a server-built `{ endsAt: { $gt: now } }` would be wrapped too (my inference from the example, not stated on the page; Stage 2 tests will confirm). So user input is reduced to plain strings by zod and never placed in a filter as an object. Search stays safe because it is done in application code.
Rejected: Global `sanitizeFilter` with `trusted()` wrappers everywhere — easy to forget one.
Revisit when: A query must accept an object from a user.

## 2026-12-20 — Vercel entry point is src/app.ts with `export default app`; local start is src/dev.ts; the language router is mounted twice (/uz and /ru) after the special routes
Why: Vercel detects Express in `src/app.ts` among a listed set of paths (vercel.com/docs/frameworks/backend/express, checked 2026-12-20), so one entry file avoids mixing two entry styles. Express 5 does not accept regex route patterns, and a bare `/:lang` route would also swallow `/health` and `/admin`; mounting the public router under `/uz` and `/ru` after `/health`, `/api`, `/admin` and `/bot` removes the clash.
Rejected: `api/index.ts` plus rewrites — extra configuration. `/:lang` first — captures special routes.
Revisit when: The app is split into several functions.

## 2026-12-20 — Two Telegram bots: production (webhook only) and a development bot (long polling)
Why: One bot cannot receive updates by webhook and by polling at the same time (core.telegram.org/bots/api#getupdates), so running the project locally would switch off the live webhook. Mini App buttons use the production base URL, never a Vercel preview link, which may ask for a login.
Rejected: One bot and switching modes by hand — breaks the live demo.
Revisit when: Never needed for a small project.

## 2026-12-20 — Build order: deploy and the Telegram webhook on day 1, then portal, map, admin, bot + Mini App, release (6 stages, 0.1.0 → 1.0.0)
Why: Telegram works only over HTTPS and must be tested on a real phone (PRD success criteria), so the riskiest integration is proven first. The portal and map are the core of the product (PRD risk list), so they come before admin and bot; seed data lets the bot and map work before the admin panel exists. Plan and fallback list: docs/STAGES.md. Proposed by Claude in Phase 3, pending the developer's review.
Rejected: Admin first (classic CRUD order) — leaves deploy and Telegram to the end, when there is no time to fix them. Bot first — the bot only repeats data the portal already shows.
Revisit when: A stage slips by more than one day; then the fallback list in docs/STAGES.md is applied.

## 2026-12-20 — Layered single app: routes → controllers → services → models; the bot and the site call the same services
Why: PRD F12 says the site, bot and Mini App must show the same data; putting search, the active-promotion rule and audit logging in services/ means one implementation and one set of tests. Proposed by Claude in Phase 3, pending the developer's review.
Rejected: Logic inside route handlers — faster to write, but the bot would duplicate it. Separate bot service — two deploys for one database.
Revisit when: The bot or the admin panel needs to scale separately from the site.

## 2026-12-20 — UI language lives in the URL (/uz/..., /ru/...); content fields are stored as { uz, ru }
Why: SEO is a TZ requirement; with a URL prefix each language version is a separate indexable page and a shared link keeps its language. Proposed by Claude in Phase 3, pending the developer's review.
Rejected: Language in a cookie — simpler, but search engines see only one language. Separate collections per language — duplicated data.
Revisit when: A third language is added (the { uz, ru } shape then grows to { uz, ru, en }).

## 2026-12-20 — Admin CSRF defence: HMAC-signed token in every admin form + SameSite=Strict cookie + Origin header check
Why: OWASP CSRF Cheat Sheet (checked 2026-12-20): tokens are the main defence; SameSite is only defence in depth; Origin verification is a recommended extra check. Express has no built-in CSRF protection and the old csurf package is deprecated, so a small middleware is written and tested. Proposed by Claude in Phase 3, pending the developer's review.
Rejected: SameSite cookie only — OWASP says it does not replace a CSRF defence. Unmaintained csurf package.
Revisit when: The admin panel becomes a JSON API used from another origin.

## 2026-12-20 — Password hashing library: @node-rs/argon2 (Argon2id by default)
Why: OWASP recommends Argon2id (RESEARCH 6.1). @node-rs/argon2 2.0.2 ships prebuilt binaries with "no node-gyp and postinstall" (npmjs.com, checked 2026-12-20), which avoids native build problems on Vercel. Proposed by Claude in Phase 3, pending the developer's review.
Rejected: argon2 (may need node-gyp at install). bcrypt — OWASP's second choice, truncates passwords at 72 bytes.
Revisit when: The package stops being maintained or fails to load on Vercel (then fall back to bcrypt with work factor >= 10 and record it).

## 2026-12-20 — Tests: Vitest + Supertest + mongodb-memory-server; the Vercel build command runs the tests, so a failing test blocks the deploy
Why: Vitest runs TypeScript without extra setup (latest stable 5.1.2, checked 2026-12-20); Supertest calls the Express app without opening a port; an in-memory MongoDB keeps tests fast and off the real Atlas data. AGENTS.md section 7: the deploy must not go out if tests fail. Proposed by Claude in Phase 3, pending the developer's review.
Rejected: Jest — needs extra TypeScript configuration. GitHub Actions as the only gate — Vercel would still deploy on push.
Revisit when: Tests become slow (> 1 minute) or a second developer joins (then add GitHub Actions on pull requests).

## 2026-12-20 — Images are uploaded through the server (jpeg/png/webp, <= 2 MB) and stored in Vercel Blob; the database keeps only the URL
Why: Vercel Hobby limits a request body to 4.5 MB (RESEARCH 7); 2 MB is well below it and enough for a compressed 1600 px photo. A normal form POST is simpler than direct browser-to-Blob uploads. Proposed by Claude in Phase 3, pending the developer's review.
Rejected: Direct client upload to Blob — needed only for large files. Images in MongoDB — fills the 0.5 GB M0 quickly.
Revisit when: Tenants upload many or large images (P1 tenant cabinet).

## 2026-12-20 — Promotion dates are entered as Tashkent calendar days; a promotion ends at 23:59:59 Tashkent time of its end date; expiry is checked at query time (no cron)
Why: Shoppers and the admin think in local days; filtering at query time (one shared activeFilter()) means an expired promotion disappears everywhere at once (PRD F8) without a scheduled job, which Vercel Hobby would limit. ASSUMPTION A11 in PRD; the client did not specify.
Rejected: Storing plain dates without a time zone — a promotion would end at 05:00 Tashkent (midnight UTC). A daily cron that deactivates promotions — extra moving part, up to a day late.
Revisit when: The client asks for promotions that end at a specific hour.

## 2026-12-20 — Developer approved the search-normalisation approach (shared normalize() + stored searchKey); this confirms the entry of the same day that was "pending the developer's approval"
Why: Approved by the developer on 2026-12-20, with two conditions kept as requirements: exact matches are ranked first, normalisation-only matches after; and search works the same across scripts (Cyrillic, current Latin, the 2026 alphabet letters Ş Ç Ö Ğ, õ, all apostrophe variants). Field name follows the chosen MongoDB stack: searchKey.
Rejected: See the earlier entry (unaccent-only, external search service, pg_trgm).
Revisit when: Same as the earlier entry.

## 2026-12-20 — MVP stack: Express 5 + TypeScript + Handlebars (server-rendered) + MongoDB Atlas (Mongoose) + JWT in an httpOnly cookie + grammY (express adapter), deployed on Vercel Hobby
Why: Chosen by the developer on 2026-12-20 from the options in docs/RESEARCH.md 3.1–3.2. Every part is a tool the developer already knows (Node.js, Express, TypeScript, MongoDB, Mongoose, JWT, Handlebars), which matters most with a 7-day deadline. Server rendering covers the TZ SEO requirement; the map is inline SVG + svg-pan-zoom; the Mini App is the same pages inside Telegram. Atlas M0 (0.5 GB, 500 connections) is enough for 12 stores and does not expire (pauses only after 30 days with no connections). Vercel runs Express as one function with free HTTPS (vercel.com/docs/frameworks/backend/express, checked 2026-12-20). The TZ stack (Next.js, PostgreSQL) was a non-binding suggestion.
Rejected: Express + Handlebars + PostgreSQL (Neon) — SQL is new to the developer, 1–2 days of learning. Next.js + PostgreSQL — React/Next.js would have to be relearned. Express API + React SPA — weak SEO, two builds. Python (FastAPI + aiogram) on Render — free Postgres deleted after 30 days, 15-minute sleep delays the bot.
Revisit when: Marketplace, orders or payments (P2) are started (heavily related data favours PostgreSQL), or Atlas M0 limits are reached.

## 2026-12-20 — Search normalisation runs in application code: one shared normalize() function and a stored search_key column; no pg_trgm or external search service in the MVP
Why: Research (docs/RESEARCH.md 2.3). One function used by the site, the bot and the Mini App gives the same results everywhere (PRD F12) and is easy to unit-test. Cyrillic rules such as е→ye at word start and ц→ts/s are awkward in SQL, and on Neon the unaccent rules file cannot be changed (neon.com/docs/extensions/unaccent, checked 2026-12-20). With 12 stores a full scan is instant. Ranking: exact match first, normalised-only matches after. Proposed by Claude, pending the developer's approval.
Rejected: PostgreSQL unaccent + translate() only — rules not editable on Neon, harder to test. Algolia/Meilisearch — an extra service and key for 12 stores. pg_trgm typo search — P2.
Revisit when: The store list grows past a few hundred, or shoppers need typo-tolerant search.

## 2026-12-20 — The Ş Ç Ö Ğ letters are the official 2026 Uzbek alphabet (law signed 2026-10-21, in force 2027-04-22); this closes the "new alphabet" ASSUMPTION of the script decision of the same day
Why: gov.uz (uzbmb news 241113), gazeta.uz (2026-09-10) and uzdaily.uz, checked 2026-12-20: Sh→Ş, Ch→Ç, Oʻ→Ö, Gʻ→Ğ, Ng is no longer a separate letter. The mapping the developer confirmed (ş=sh, ç=ch, ğ=g', ö=o') matches the law exactly. õ is not in the official alphabet (2023 proposal, not adopted) but stays mapped to o' as a typing variant. Store names after April 2027 may be written in old Latin, new Latin or Cyrillic, so normalisation is a requirement, not a nicety.
Rejected: Treating ş ç ğ ö as rare Turkish-keyboard typos only — they become the official spelling.
Revisit when: Implementing rules for the reform are published and change the apostrophe or Ng spelling.

## 2026-12-20 — Prompts from the Claude app thread are copied into ai-log/raw/ by hand (override of "never edit raw")
Why: AGENTS.md says raw logs are written only by the hook and never edited, but the hook does not run for prompts sent through the Claude app thread, so today's real prompts were missing from raw/. The developer explicitly asked to save them there as close to the original as possible (precedence: developer's instruction > AGENTS.md). Entries are marked with a comment and the source "claude-app (project thread)".
Rejected: Leaving raw/ without these prompts — the submission checks that all prompts are present. Silently editing the hook entries — the two original /holat lines stay untouched.
Revisit when: The hook can capture app-thread prompts, then stop copying by hand.

## 2026-12-20 — Search normalisation: Latin, Cyrillic and Turkish-style letters (ş ç ğ ö õ) give the same results; this supersedes the script decision of the same day
Why: The developer clarified that "old/new alphabet" meant more than Cyrillic vs Latin: shoppers also type with Turkish-style letters, and "sharf", "şarf", "do'kon", "dokon", "дўкон" must all find the same store. Query text and stored names are reduced to one canonical form before matching. Rules and open points: docs/brainstorm/04-qidiruv-va-audit.md. Mapping confirmed by the developer on 2026-12-20: ş=sh, ç=ch, ğ=g', ö=õ=o'; with or without apostrophe both match. Ranking: exact matches first, matches found only through normalisation after them, so extra results do not get in the way. How it is implemented is left to Research.
Rejected: Cyrillic + Latin only (the earlier decision) — misses Turkish-style typing. Exact-match search — shoppers would miss stores because of apostrophes or keyboard layout.
Revisit when: Research shows a wrong letter mapping, or the store list grows so much that normalisation hurts precision.

## 2026-12-20 — Simple audit log is in the MVP (P0): admin identity, what changed, when; advanced audit features deferred
Why: The TZ makes the change log an acceptance criterion of the admin panel, and the simple version is cheap. Developer's decision; it supersedes the P1 placement in the MVP scope decision of the same day.
Rejected: Keeping it in P1 — would break a TZ acceptance criterion. Full audit (old/new values, filters, export, undo) — too much for 7 days.
Revisit when: Tenant roles are added (P1), then the log must record who changed what per store.

## 2026-12-20 — Demo mall is named "Mohir Mall"
Why: The client's name is hidden in the inputs ([...]); the brief asks for an invented name. Chosen by the developer.
Rejected: Leaving it as a placeholder — the UI, bot and texts need a real-looking name.
Revisit when: A real client name and brand book are available.

## 2026-12-20 — MVP has one Admin role; the access model must allow adding moderator, tenant and analyst roles later
Why: 7-day deadline; the TZ lists 4 roles (superadmin, content manager, tenant, analyst), but in the demo one person manages stores, categories, floors and promotions. Developer's decision.
Rejected: All 4 TZ roles in the MVP — too much auth and UI work for 7 days.
Revisit when: The tenant cabinet (P1) is started.

## 2026-12-20 — Two kinds of promotions: mall-wide (not tied to a store, e.g. Black Friday) and store promotions
Why: Voice message 2 mentions promotions run by the mall itself and by stores; the developer confirmed both are needed.
Rejected: Store-only promotions (as in the TZ table) — cannot show a mall-wide campaign.
Revisit when: Promotions need targeting by category or floor.

## 2026-12-20 — Store search works across Uzbek scripts (Cyrillic and Latin, incl. the new Latin alphabet); UI languages stay uz (Latin) + ru
Why: TZ section 6 requires search over Latin and Cyrillic Uzbek; the developer asked for both the "old" and the "new 2026" alphabet. ASSUMPTION: "old" = Cyrillic, "new" = Latin (current and reformed letters); the reform's exact letters are checked in Research.
Rejected: Latin-only search — many shoppers still type in Cyrillic.
Revisit when: Research shows the reformed alphabet is not in use, or analytics show which script people type.

## 2026-12-20 — MVP scope: 2-floor demo mall, P0/P1/P2 priorities, analytics and tenant self-service deferred to P1
Why: The client TZ estimates 8–13 weeks for a team; we have 7 days (deadline 2026-12-27 23:59 Tashkent) and one developer. TZ section 12 itself recommends a pilot with 10–15 stores and 1 floor. We use 2 floors (12 stores, 5 categories, uz + ru) so floor switching and auto-opening the right floor can be demonstrated. P0 = home, mall info, store catalog + search (name/category/floor), 2-floor SVG map, store cards, phone/Telegram contact, promotions with expiry, shopper Telegram bot, Telegram Mini App, admin panel (secure login + CRUD), uz/ru. P1 = simple analytics, tenant cabinet, moderation, admin audit log. P2 = CSV/Excel import, QR, product catalog, marketplace, orders, payments, delivery, loyalty, CRM/POS, advanced analytics. Source: developer brainstorm (docs/brainstorm/02-dasturchi-brainstormi.md).
Rejected: Full TZ MVP (analytics, 4 roles, tenant cabinet with moderation, audit log, import) — does not fit 7 days with tests and docs. Single-floor pilot exactly as in TZ section 12 — cannot show floor switching.
Revisit when: P0 is done before day 5, or the client confirms that tenant self-service (voice message 2) is a must for the first release.
