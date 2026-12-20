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
