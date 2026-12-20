# Lessons

One line per mistake that was corrected or gotcha that was found, plus the rule
that prevents it next time. Newest first.

<!--
- YYYY-MM-DD — <what happened> → Rule: <what we do from now on>
  e.g. 2026-12-20 — Deploy failed because .env was missing on the server → Rule: every new env var goes into .env.example in the same commit.
-->

- 2026-12-20 — Claude ilovasi orqali yuborilgan promptlar `ai-log/raw/` ga avtomatik tushmadi (hook faqat terminalda ishlaydi) → Rule: bunday sessiyalarda promptlar `ai-log/sessions/` jurnaliga so'zma-so'z yoziladi; topshirishdan oldin raw va sessions solishtiriladi (`baho`).
- 2026-12-20 — Planning draft claimed tests "need no internet" (mongodb-memory-server downloads a MongoDB binary on first use) and planned a 60-second in-memory cache (wrong on Vercel, which can run several instances) → Rule: every claim about a tool or hosting limit is checked in its official docs before it goes into ARCHITECTURE.md, and an independent audit runs before Planning is approved.
- 2026-12-20 — Draft F5 test only checked that a zone had `is-selected`, and its expected values would have come from the code under test → Rule: expected values for tests are written by hand in a fixture, never taken from the function being tested.
