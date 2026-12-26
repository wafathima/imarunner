# Testing

| Suite | Command | Covers |
|---|---|---|
| Unit | `npm run test:unit` | Brand, model and generation parsing (incl. incorrect generations and sizes mistaken for generations), duplicate detection, price, currency and URL validation (invalid prices), spec diffs and conflicts, price stats and genuine-drop detection (stale and insufficient data), comparison engine, AI advisor ranking, feed/CSV/RSS/PA-API/Flipkart mappers, SigV4 signing, integration status honesty (unavailable integrations) |
| Integration | `npm run test:integration` | Real PostgreSQL plus a local HTTP feed server, driven through the actual job runner: Not Connected skips, discovery, matching, drafts, invalid price/URL/currency rejection, non-running-shoe filtering, idempotent re-runs (no duplicates), price history only on change, suspicious-drop approval hold, spec-change detection with approval and versioning (old generation untouched), publishing a new generation, source failure → ERROR status and admin alert |
| End-to-end (HTTP) | `E2E_BASE_URL=http://localhost:3000 E2E_ADMIN_EMAIL=… E2E_ADMIN_PASSWORD=… npm run test:e2e` | Security headers, CSRF, route protection, XSS escaping, SQL injection safety, request validation, login rate limiting, registration and session cookie flags, admin permission denial for users, wishlist and alerts, review email-verification gate, DPDP export and deletion, typo-tolerant search and intent, facets, comparison API, advisor (≤5 real products), admin job queued and executed by the worker |

`npm test` runs unit and integration tests. The integration suite **drops and recreates** the schema in `TEST_DATABASE_URL` (default `runspec_test`) and never touches the development database.

Responsive checks: pages were rendered at 390 px and 1366–1440 px in light and dark modes with Playwright, checking for horizontal overflow and console errors (none found).

Performance: catalogue and search responses are cached in Redis (90–300 s). The trigram and full-text GIN indexes keep search sub-50 ms on the seeded catalogue. For load testing, run a tool such as k6 against `/api/search` and `/shoe/:slug` before launch.

Last run (25 Nov 2026): **77 unit + integration tests passed, 16 e2e tests passed.**
