# I’m a Runner — Running Shoe Intelligence Platform (India)

I’m a Runner is a full-stack platform for discovering, comparing and buying running shoes. It covers specifications with per-field sources, a 2–4 shoe comparison engine, verified price history, an AI shoe advisor, reviews, editorial content, and an **automated data-intelligence system**. That system discovers new shoes and generations, validates and versions specifications, synchronises retailer prices and stock, and sends changes through configurable approval rules.

> **Honesty by design.** No prices, reviews, ratings or analytics are fabricated. Weight, stack and drop are shown only when a published source states them (each value links to its source page, see `prisma/verified-specs.ts`); anything unsourced is shown as *"Not yet verified"*, never guessed. Cushioning/stability/usage classes are labelled *Editorial*. Every integration shows **Not Connected** until real credentials and configuration exist. Every dashboard number is a live database query.

## Quick start (local)

Prerequisites: Node 22, PostgreSQL 16, Redis 7 (or run `docker compose up` instead).

```bash
cp .env.example .env               # set DATABASE_URL, REDIS_URL, SESSION_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm ci
npx prisma migrate deploy          # schema + trigram search
npm run db:seed                    # roles, brands, categories, retailers, data sources, catalogue with sourced specs, guides, first admin
npm run build && npm start         # web on http://localhost:3000
npm run worker                     # background jobs (separate process)
```

Sign in at `/login` with `ADMIN_EMAIL` / `ADMIN_PASSWORD`, then open **/admin/data-intelligence**.
To add more admins later, run `npm run admin:create -- you@example.com "Strong password 123" super_admin`.

Docker: `docker compose up --build` starts PostgreSQL, Redis, a migrate/seed step, the web app and the worker.

## What's inside

| Area | Highlights |
|---|---|
| **Public site** | All 23 routes (home, catalogue, finder, compare, brands, shoe pages, categories, best lists, price comparison and history, reviews, guides, AI advisor, releases, upcoming, deals, legal pages). The design is premium minimal, with white and charcoal plus an electric-cobalt accent, light and dark modes, and mobile-first layouts. |
| **Search** | PostgreSQL `pg_trgm` typo tolerance ("pegasis" → Pegasus), autocomplete, price and purpose intent ("trail under 5000"), 17 faceted filters, 8 sort orders, pagination, and Redis result caching. |
| **Generations** | Every generation is its own record with its own specs, images, prices, reviews and listings. Generations link to previous and next ones, have a generation-comparison feature, and old specs are never overwritten. |
| **Compare** | 2–4 shoes with highlighted differences, a lightest / lowest-verified-price marker, weight and price deltas, pros and trade-offs, shareable and saveable URLs, and no declared "winner". |
| **AI advisor** | 12 questions feed a weighted ranking over database products only and return the top 5 with reasons and limitations. An optional Claude-written summary is restricted to the ranked products. |
| **Price intelligence** | Price history is recorded on every verified change. "Genuine drop" means below the 30-day *median*, with inflate-then-discount detection. Prices are labelled "lowest observed", and price alerts use size matching. |
| **Data intelligence (Module 21)** | Connectors (Amazon PA-API 5, Flipkart Affiliate, CSV/JSON partner feeds, brand RSS, manual import), BullMQ schedules, validation, duplicate prevention, publishing rules, approvals, versioned history, notifications and dashboard. |
| **Accounts** | Email signup with verification, login, password reset, Google OAuth, profile, favourite brands, wishlist, saved comparisons, price alerts, reviews, notification preferences, and DPDP data export and deletion. |
| **Admin** | All 19 admin routes, each gated by role-based permissions, plus audit logs. |
| **CMS** | Markdown rich editor with toolbar, secure image uploads, SEO fields, drafts, scheduling, revisions and editorial review. |
| **SEO** | SSR pages, dynamic metadata, canonical URLs, Open Graph, Product/Brand/Breadcrumb/Article JSON-LD (review schema only with genuine reviews), sitemap and robots. |

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): stack, modules, data model, request flow, technology substitutions
- [docs/DATA_INTELLIGENCE.md](docs/DATA_INTELLIGENCE.md): discovery pipeline, validation, publishing rules, jobs, notifications, versioning
- [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md): connecting Amazon, Flipkart, partner feeds, brand feeds, SMTP, Google, Anthropic
- [docs/API.md](docs/API.md): REST endpoints, authentication, permissions, validation and errors
- [docs/ADMIN.md](docs/ADMIN.md): admin setup, roles, daily workflows
- [docs/TESTING.md](docs/TESTING.md): unit, integration and e2e suites
- [docs/VPS.md](docs/VPS.md): **hosting on your own VPS** with Docker: HTTPS, backups of the database and photos, updates (recommended)
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): production deployment on AWS, monitoring, security checklist
- [docs/BACKUP.md](docs/BACKUP.md): backup and recovery
- [docs/DATA_POLICY.md](docs/DATA_POLICY.md): data provenance, demo data, privacy and DPDP
- [docs/STATUS.md](docs/STATUS.md): completed modules, known limitations, remaining work

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Next.js web app |
| `npm run worker` | BullMQ worker (scheduled and manual jobs, heartbeat) |
| `npm run db:migrate` / `db:seed` | Apply migrations / seed reference and demo data |
| `npm run admin:create` | Create or promote an administrator |
| `npm test` | Unit and integration tests (uses `TEST_DATABASE_URL`, which is wiped) |
| `npm run test:e2e` | HTTP end-to-end tests against a running server (`E2E_BASE_URL`) |
| `npm run backup` / `restore` | PostgreSQL backup and restore |
