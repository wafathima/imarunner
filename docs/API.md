# REST API

Base URL: `${APP_URL}/api`. Requests and responses are JSON (UTF-8) unless noted.

## Conventions
- **Success:** `{ "ok": true, "data": … }`
- **Error:** `{ "ok": false, "error": { "code": "…", "message": "…", "details"?: … } }`

| Status | Codes |
|---|---|
| 400 | `invalid_json`, `invalid_token` |
| 401 | `unauthenticated`, `invalid_credentials` |
| 403 | `forbidden`, `csrf_rejected`, `email_unverified`, `account_disabled` |
| 404 | `not_found` |
| 409 | `email_taken`, `duplicate`, `already_reviewed`, `slug_taken`, `cannot_apply` |
| 413 | `too_large` |
| 422 | `validation_error` (zod `details.fieldErrors`), plus specific codes |
| 429 | `rate_limited` |
| 500 | `internal_error` (no internals leaked) |

- **Authentication:** session cookie `rs_session` (HttpOnly, SameSite=Lax, Secure in production), created by `/api/auth/login`, `/register` or Google OAuth.
- **CSRF:** state-changing requests must be same-origin. Middleware rejects a mismatched `Origin` with 403.
- **Rate limits** (per client IP, Redis or in-memory): login 10/15 min · register 5/h · forgot 5/h · search 120/min · advisor 20/min · reviews 5/h · contact 5/h · newsletter 5/10 min · uploads 30/10 min.
- **Permissions:** admin endpoints require `admin.access` plus the listed permission. Roles: user, editor, data_steward, admin, super_admin (matrix in /admin/users).

## Public
| Method | Path | Description |
|---|---|---|
| GET | `/products` | Catalogue with all filters below; `page`, `perPage` (≤60), `sort` |
| GET | `/products/:idOrSlug` | Generation detail with spec + per-field provenance, pricing summary, lineage |
| GET | `/products/:id/prices` | Verified current retailer listings (`buyUrl` → `/go/:listingId` affiliate redirect) |
| GET | `/products/:id/price-history?retailer=&days=` | Recorded prices + statistics from recorded data only |
| GET | `/products/:id/reviews?sort=helpful\|newest\|highest\|lowest&minRating=` | Approved reviews |
| POST | `/products/:id/reviews` | *auth, verified email*: `{ overall 1–5, ratings{comfort,fit,cushioning,grip,durability,breathability,performance}, title, body ≥40, runningExperience?, weeklyKm?, dateOfUse?, kmUsed? }` → PENDING |
| POST | `/reviews/:id/vote` · `/reviews/:id/report {reason}` | *auth* helpful vote / report |
| GET | `/brands` · `/brands/:slug` | Brands, models, generations |
| GET | `/search` | `q, brand, category, priceMin, priceMax, gender, size, weightMax, dropMin, dropMax, stackMin, stackMax, cushioning, stability, surface, usage, distance, width, waterproof=1, carbon=1, ratingMin, retailer, verifiedPrice=1, sort, page` (comma-separated lists). Returns items, total, pages, facets, appliedIntent |
| GET | `/search/suggest?q=` | Autocomplete: shoes, brands, categories, price intent |
| POST | `/compare` | `{ generationIds[2–4], save?, title? }` → `{ shareKey, url, comparison }` |
| GET | `/compare/:shareKey` | Stored comparison |
| POST | `/advisor/recommendations` | `{ answers: {experience, weeklyKm, usualDistance, goal, surface, budgetMax, cushioning, lightweight, preferredBrand?, shoeSize?, wideFit, support}, narrative? }` → top 5 |
| POST | `/newsletter` · GET `/newsletter/confirm?token=` · GET/POST `/newsletter/unsubscribe?token=` | Double opt-in, one-click unsubscribe |
| POST | `/contact` · `/track` | Contact form · first-party analytics events |
| GET | `/health` | DB/Redis/worker status (503 if DB down) |

## Account (auth)
| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | `{name, email, password(≥10, letters+digits), acceptTerms:true, marketing?}` |
| POST | `/auth/login` · `/auth/logout` · `/auth/forgot {email}` · `/auth/reset {token,password}` · `/auth/resend` | Session lifecycle (forgot never reveals whether an account exists) |
| GET | `/auth/verify?token=` · `/auth/google` · `/auth/google/callback` | Email verification · Google OAuth |
| GET/POST | `/wishlist` · DELETE `/wishlist/:id` | Wishlist (`id` = item id or generation id) |
| GET/POST | `/price-alerts` · DELETE `/price-alerts/:id` | `{generationId, targetPrice, size?}` |
| GET/POST | `/notifications` | List · mark read `{ids?}` |
| PATCH | `/me` | Profile & notification preferences |
| DELETE | `/me` | `{password?, confirm:"DELETE"}` — account erasure (DPDP) |
| GET | `/me/export` | JSON data export (attachment) |

## Admin
| Method | Path | Permission |
|---|---|---|
| GET | `/admin/dashboard` | data.view — live metrics + data health |
| GET | `/admin/discoveries?status=&type=&source=&page=` | data.view |
| POST | `/admin/approvals/:id` `{decision: APPROVE\|REJECT, note?, overrides?}` | data.approve (editorial items: content.publish) |
| GET | `/admin/sync-jobs?status=&jobType=&page=` | data.view |
| POST | `/admin/sync-jobs/:id/retry` | jobs.run |
| POST | `/admin/jobs/run` `{jobType, dataSourceId?, inline?}` | jobs.run (falls back to inline when Redis is absent) |
| PUT | `/admin/schedules/:jobType` `{cron, enabled, maxAttempts, backoffMs}` | settings.manage |
| POST/PUT | `/admin/integrations` · `/admin/integrations/:id` · POST `/admin/integrations/:id/test` | integrations.manage |
| GET/PUT | `/admin/rules` `{changeType, mode}` · PUT `/admin/settings` `{key, value}` | settings.manage |
| POST | `/admin/import` (multipart file, retailerId?, kind) | data.approve |
| POST | `/admin/products` · PUT/DELETE `/admin/products/:id` · PUT `/admin/products/:id/spec` · POST/DELETE `/admin/products/:id/images` | products.write / specs.write |
| POST | `/admin/brands` · PUT `/admin/brands/:id` | brands.write |
| POST | `/admin/retailers` · PUT `/admin/retailers/:id` · PUT `/admin/listings/:id` | retailers.write |
| POST | `/admin/prices` `{listingId, price, mrp?, inStock?, sourceNote}` | prices.write (runs the full validation pipeline) |
| POST | `/admin/reviews/:id` `{action: approve\|reject\|verify_purchase\|unverify_purchase\|resolve_reports, note?}` | reviews.moderate |
| PUT | `/admin/users/:id` `{roleKey?, disabled?}` | users.manage |
| POST | `/admin/articles` · PUT/DELETE `/admin/articles/:id` | content.write / content.publish |
| POST | `/admin/uploads` (multipart image ≤5 MB, JPEG/PNG/WebP/AVIF by magic bytes) | content.write |
| GET | `/admin/reports/:name.csv` (`affiliate-clicks`, `registrations`, `page-views`, `price-history`, `sync-jobs`, `missing-specs`) | analytics.view / prices.write / data.view |

`GET /go/:listingId` records an affiliate click (no PII; bots excluded) and 302-redirects to the retailer.
