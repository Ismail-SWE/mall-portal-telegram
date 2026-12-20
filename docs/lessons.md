# Lessons

One line per mistake that was corrected or gotcha that was found, plus the rule
that prevents it next time. Newest first.

<!--
- YYYY-MM-DD — <what happened> → Rule: <what we do from now on>
  e.g. 2026-12-20 — Deploy failed because .env was missing on the server → Rule: every new env var goes into .env.example in the same commit.
-->

- 2026-12-20 — Claude ilovasi orqali yuborilgan promptlar `ai-log/raw/` ga avtomatik tushmadi (hook faqat terminalda ishlaydi) → Rule: bunday sessiyalarda promptlar `ai-log/sessions/` jurnaliga so'zma-so'z yoziladi; topshirishdan oldin raw va sessions solishtiriladi (`baho`).
