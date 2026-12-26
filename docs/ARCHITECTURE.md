# Architecture

## Stack

| Layer | Choice | Notes |
|---|---|---|
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 3 | Server components and SSR for SEO, with client components for interactions |
| Backend | Modular Next.js route handlers (`app/api/**`) and a service layer in `lib/**` | Input validation with zod and a uniform `{ ok, data \| error }` envelope |
| Database | PostgreSQL 16 through Prisma 6 | Migrations in `prisma/migrations`; extension `pg_trgm` |
| Search | PostgreSQL trigram + full-text indexes | **Substitution** for Elasticsearch (see below) |
| Cache | Redis via `ioredis` | Search and facet caching, rate limiting, worker heartbeat; degrades gracefully when absent |
| Jobs | BullMQ on Redis, in a separate worker process (`worker/index.ts`) | Job schedulers mirror the `job_schedules` table; exponential-backoff retries |
| AI | Weighted ranking engine (`lib/advisor.ts`) plus an optional Claude (Anthropic SDK) summary | The model only sees ranked database products |
| Auth | Own session auth: bcrypt, random session tokens (SHA-256 stored), HttpOnly SameSite cookies, Google OAuth | RBAC with `roles`, `permissions` and `role_permissions` |
| Storage | Local `public/uploads` with magic-byte validation | S3 adapter is a documented extension point (`lib/storage.ts`) |
| Analytics | First-party `analytics_events`; PostHog optional | Cookie-less session keys; IPs stored only as HMAC hashes |

### Technology substitutions (documented as required)
- **Elasticsearch → PostgreSQL `pg_trgm` + `to_tsvector`.** This gives typo tolerance, partial matching and ranking with no extra infrastructure, and is adequate for tens of thousands of generations. The search API is isolated in `lib/catalog.ts` (`searchGenerationIds`, `suggestions`), so an Elasticsearch or OpenSearch implementation can replace it without touching pages.
- **NestJS → modular Next.js API services.** The prompt allows either.
- **Python recommendation service → TypeScript.** The ranking is deterministic, weighted scoring over structured data and does not need a separate service; it is unit-tested in `tests/unit/compare-advisor.test.ts`.

## Code layout

```
app/                 routes (public, (auth), (account), admin/**, api/**), sitemap, robots
components/          design system (ui.tsx, product-card, charts, filters, compare, modal, toast…), admin UI
lib/
  catalog.ts         catalogue queries, search, facets
  compare.ts         comparison engine          advisor.ts / advisor-service.ts   AI advisor
  prices.ts          price stats + genuine drop detection
  validation/        identity (brand/model/generation parsing, duplicates), commerce (price/URL), specs (diffs/conflicts)
  connectors/        amazon.ts, flipkart.ts, feed.ts, rss.ts, manual.ts, http.ts (polite rate-limited client), index.ts (status)
  ingestion/         pipeline.ts (Module 21 core), approvals.ts, catalogue.ts, rules.ts, alerts.ts
  jobs/              queue.ts (BullMQ + schedules), runner.ts (every job type → sync_jobs/sync_logs)
  auth/              session, permissions, password, accounts
  admin/             dashboard metrics, analytics, schemas
worker/index.ts      background worker
prisma/              schema, migrations, seed (+ seed-data.ts, guides.ts)
tests/               unit, integration (real Postgres + local feed server), e2e (HTTP)
```

## Data model (PostgreSQL)

All 40 required tables exist with the requested names. Supporting tables are `role_permissions`, `sessions`, `auth_tokens`, `performance_assessments`, `review_votes`, `review_reports`, `article_revisions`, `newsletter_subscribers`, `email_outbox`, `contact_messages`, `analytics_events`, `placements`, `affiliate_conversions`, `publishing_rules`, `job_schedules` and `app_settings`.

Key integrity rules:
- `shoe_models (brandId, name)` is unique. `shoe_generations.previousGenerationId` is unique, which gives a strict lineage chain.
- `shoe_specifications` is one row per generation, versioned with `version`. Each field's provenance lives in `specification_sources`, and every change is appended to `specification_history` (previous value, new value, origin, source URL, approval status, approver).
- `retailer_listings (retailerId, externalId)` is unique. `price_history` is append-only and written only on verified change.
- `discovery_records (dataSourceId, payloadHash)` is unique, so the same payload is stored once per source (duplicate prevention).
- Soft deletion (`deletedAt`) applies to users, brands, models, generations, reviews and articles. Created and updated timestamps are everywhere.
- Derived caches on `shoe_generations` (`lowestPrice`, `avgRating`, `popularityScore`) are recomputed only from real listings, reviews and analytics.

## Request flow examples
- **Shoe page:** SSR `app/shoe/[slug]` → `getGenerationBySlug` → JSON-LD Product (offers only with verified listings; aggregateRating only with approved reviews).
- **Price sync:** BullMQ scheduler → `runJob("PRICE_SYNC")` → for each retailer source: connector `fetchOffers` → `processItems` → `applyListingUpdate` (validate, then auto-apply or queue) → `price_history` → `recomputeGenerationPricing` → `evaluateAlertsForGeneration`.
