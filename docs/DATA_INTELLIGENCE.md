# Automated Running Shoe Data Intelligence (Module 21)

## A. Discovery sources & connectors
| Connector | Source types | Discovers | Prices/stock | Credentials |
|---|---|---|---|---|
| `AMAZON_PAAPI` | Retailer API (amazon.in) | SearchItems by brand keywords | GetItems (10 per call) | `AMAZON_PAAPI_ACCESS_KEY`, `AMAZON_PAAPI_SECRET_KEY`, `AMAZON_PAAPI_PARTNER_TAG` |
| `FLIPKART_AFFILIATE` | Retailer API | search.json | product.json | `FLIPKART_AFFILIATE_ID`, `FLIPKART_AFFILIATE_TOKEN` |
| `PRODUCT_FEED` | Affiliate feeds (Myntra, AJIO, Tata CLiQ, Decathlon), brand catalogue feeds, approved third parties | JSON/CSV rows (Google Merchant columns + spec columns) | same feed | optional token via `config.authEnvKey` |
| `RSS` | Brand newsrooms / press releases | Running-related announcements → upcoming releases | — | none |
| `MANUAL` | Editorial import (CSV/JSON upload in /admin/discovery, manual price entry) | rows | rows | admin permission |

Brands without an authorised feed or API are **not scraped**. They use the manual import and editorial verification workflow. The HTTP client identifies itself as `ImARunnerBot/1.0` and surfaces any 401 or 403 as an error. It never retries around access controls or tries to evade bot protection. The link checker treats 401, 403, 429 and 5xx responses as *inconclusive* and does not change the listing's state for them.

## B. Schedules (editable in /admin/jobs; timezone `JOB_TIMEZONE`, default Asia/Kolkata)
| Job | Default | Purpose |
|---|---|---|
| PRODUCT_DISCOVERY | daily 02:15 | Retailer/affiliate discovery |
| BRAND_MONITOR | daily 03:45 | Brand catalogue + press feeds (specs, descriptions, release info, discontinuations, colourways) |
| PRICE_SYNC | every 5 h | Retailer prices (+ affiliate links) |
| STOCK_SYNC | every 5 h (offset 30 min) | Availability & sizes only |
| LINK_VERIFICATION | weekly (Sun 04:00) | HEAD/GET check of listing URLs |
| REVIEW_SYNC | daily | No authorised external review source exists, so the job is recorded as such; it refreshes aggregates from I’m a Runner reviews |
| INTEGRATION_HEALTH | daily | Connector health checks |
| PRICE_ALERTS | hourly | Evaluate user alerts |
| SCHEDULED_PUBLISH | every 5 min | Publish scheduled articles |
| EMAIL_DISPATCH | every 2 min | Send the email outbox (if SMTP configured) |
| STALE_DATA_SCAN | daily | Expire stale prices, popularity recompute, retention purge |

Each run writes a `sync_jobs` row: type, source, trigger, attempt, start and finish times, processed/created/updated/error counts and status. Its log lines go to `sync_logs`. Source-based jobs create **one row per source**, which is what the per-source reliability metric is built from. A source that is not runnable is recorded as `SKIPPED_NOT_CONNECTED` along with the reason. Retries use BullMQ exponential backoff (`maxAttempts`/`backoffMs` per schedule). On the final failed attempt, admins get a dashboard notification and an email. Admins can retry any failed or partial run (`POST /api/admin/sync-jobs/:id/retry`). Retries are safe because the pipeline is idempotent.

## C. Validation (before anything touches production data)
1. **Name & brand**: `validateProductName`, brand and alias detection (an ambiguous "On" is only accepted at the start of the title or via a model name).
2. **Generation**: `parseProductTitle` → known-model longest match, then patterns `41`, `v14`, `1080v14`. UK/US sizes, style codes and colourways are stripped. Each result gets a confidence score.
3. **Spec changes**: `diffSpecs` ignores missing values (a source never blanks data), tolerates noise (±3 g, ±0.5 mm), marks major fields, and flags conflicts against existing values.
4. **Duplicates**: canonical identity key → exact match. Trigram similarity ≥ 0.82 → *probable* duplicate (queued). Payload hash uniqueness per source, plus an identity hash across sources.
5. **Price & currency**: positive, floor and ceiling, allowed currencies (INR), price ≤ MRP. Changes of 60% or more down, or 150% or more up, are held for review.
6. **URLs**: https only, no embedded credentials, and the host must be on the retailer's `allowedDomains` allow-list.
7. **Provenance**: every record stores source, URL, sync job and payload. Spec fields keep origin and verification status in `specification_sources`.
8. **Conflicts**: the item goes to the approval queue with a conflict list, the generation is marked `CONFLICT`, and admins get an alert.

Missing data stays missing. Connectors map only fields that are present (see `tests/unit/connectors.test.ts`).

## D. Publishing rules (configurable in /admin/settings)
| Mode | Default change types |
|---|---|
| **Automatic** | PRICE, STOCK, AFFILIATE_LINK, NEW_LISTING (exact match to a known generation) |
| **Approval required** | NEW_MODEL, NEW_GENERATION, SPEC_CHANGE, NEW_COLOURWAY, DESCRIPTION, RELEASE_INFO, DISCONTINUED |
| **Editorial review** | EXPERT_REVIEW, BUYING_GUIDE, PERFORMANCE_ASSESSMENT |

Safety overrides, regardless of rules: suspicious price changes and low-confidence or probable matches **always** need approval.

New product workflow: discover → extract → identify brand/model → match generation → duplicate check → validate specs → verify source (allow-list + approved terms) → **draft generation** (unpublished) → approval queue → publish on approval. Publishing also activates any pending listings and sends "new release" alerts to fans of that brand.

## E. Price history engine
Price history stores product, retailer, listing, size (where available), MRP, price, discount, currency, timestamp, source URL, previous price, drop % and a genuine-drop flag. A drop counts as **genuine** when the new price is ≥ 10% below the 30-day median, the window has ≥ 3 observations spanning ≥ 7 days, and there was no recent spike above 115% of the median. All thresholds are configurable. Public pages say "lowest *observed*" and show when the price was last checked. A generation has a current price only if a verified, active, in-stock listing was checked within 48 hours (configurable).

## F. Dashboard (/admin/data-intelligence)
The dashboard shows cards for brands, models, generations, discoveries today, new releases, pending verification, prices updated today, price drops today, missing specs, failed jobs, outdated records, last successful sync and worker heartbeat. Its sections are discovery, verification queue, spec changes (old vs new), price monitoring, source management and reliability, sync history, failed jobs (with retry) and data health (missing specs, invalid URLs, duplicates, unverified records, stale data). `GET /api/admin/dashboard` returns the same data.

## G. Notifications
Admins get dashboard and email notifications for: new shoe, new generation, major genuine price drop (≥ 20%, configurable), product unavailable, conflicting specifications, and final sync failure. Notifications are de-duplicated with `(userId, dedupeKey)`. Emails go through `email_outbox`; without SMTP they are kept and marked *Not configured*.

## H. Versioning
`specification_history` records every important change: spec fields, identity and release fields, listing matches, publication. Each record holds previous value, new value, origin, source URL, timestamp, approval status (APPROVED or REJECTED), the approving admin and the queue item. Rejected proposals are recorded too. Specs belong to a single generation, so a new generation never overwrites an old one.

## I. Reliability
Reliability features: scheduled workers, retries with backoff, per-source rate limiting (Redis token window), Retry-After handling, idempotent upserts and unique constraints, validation, structured job logs, the worker heartbeat, `/api/health`, credentials only in environment variables (`assertNoSecrets` rejects secrets pasted into config), backup and restore scripts, and a retention purge.
