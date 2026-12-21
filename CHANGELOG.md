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
