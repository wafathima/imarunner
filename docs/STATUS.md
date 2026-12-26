# Build status (25 Nov 2026)

## Completed and tested
| Phase | Module | State |
|---|---|---|
| 1 Foundation | Architecture, brand identity (I’m a Runner, electric cobalt accent), design system (navigation, search, product/brand/price cards, spec and comparison tables, ratings, review cards, filters, gallery/illustration, charts, recommendation cards, breadcrumbs, modals, toasts, pagination, loading/empty/error states), light and dark modes, responsive layouts, all public routes | ✅ |
| 2 Product database | 40+ table PostgreSQL schema, migrations, brands, models, independent generations with lineage, versioned specs with per-field provenance, seed | ✅ |
| 3 Discovery | Typo-tolerant search, autocomplete, intent parsing, 17 filters, facets, 8 sorts, pagination, caching, catalogue, shoe pages, brand directory | ✅ |
| 4 Comparison | 2–4 shoes, differences, deltas, pros and trade-offs, generation comparison, shareable/saved links | ✅ |
| 5 Price intelligence | Retailer management, connectors, price collection, history, genuine-drop detection, price alerts, deals, price comparison | ✅ (needs real credentials to collect data) |
| 6 Data intelligence | Module 21 A–I: discovery, schedules, validation, rules, price engine, dashboard, notifications, versioning, reliability | ✅ |
| 7 AI & UX | AI advisor, accounts (email + Google), wishlist, reviews with moderation, alerts, notifications, profile, DPDP export/delete | ✅ |
| 8 Content & SEO | CMS (editor, uploads, SEO fields, scheduling, revisions, editorial review), guides, sitemap, robots, JSON-LD, analytics and CSV reports | ✅ |
| 9 Production | Security hardening, tests (77 unit/integration + 16 e2e), Docker/compose, CI, health endpoint, backup/restore (verified), docs | ✅ |

## Needs your action before launch
1. **Credentials and partnerships:** Amazon PA-API, Flipkart Affiliate, partner feeds for Myntra, AJIO, Tata CLiQ and Decathlon, and brand catalogue/newsroom URLs. Until these exist the platform correctly shows **Not Connected** and no prices.
2. **Verify the demo catalogue** against official sources (see ADMIN.md) and add licensed product photography.
3. **SMTP, Google OAuth and (optionally) Anthropic** keys.
4. **Legal review** of privacy, terms and affiliate disclosure; appoint a Grievance Officer.

## Known limitations / remaining work
- Connectors are implemented to the public API specifications and covered by mapper and signing tests, but have **not been exercised against live Amazon or Flipkart endpoints** (no credentials in this environment). Expect small field-mapping adjustments on first connection.
- **S3 upload adapter** is not implemented; uploads use local disk, which is fine on a single node. Multi-node deployments need the S3 adapter (`lib/storage.ts`).
- **Sentry and PostHog** have environment slots and status indicators but no SDK wiring yet. First-party analytics is fully functional.
- **Push notifications** (optional in the spec) are not implemented; in-app and email notifications are.
- **Size-level price history:** the schema supports `size`, but current connectors report sizes per listing (availability), not per-size prices.
- **Performance assessments** (lab and editorial scores) can be stored, approved and displayed, but there is no dedicated admin form to author them yet.
- **Sponsored placements:** the generation-level `isSponsored` label works; the `placements` table has no admin UI yet.
- **Search** uses PostgreSQL trigram/full-text instead of Elasticsearch (documented substitution). Revisit beyond about 100k generations.
- **Rate limiting** keys on `X-Forwarded-For`; deploy behind a proxy that overwrites it.
- **Phase 2:** React Native apps are not started; the REST API is ready for them.
