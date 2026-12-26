# Deploying I’m a Runner on Vercel

The website runs on Vercel. Three things it needs come from add-ons, because Vercel has no
database, no Redis and no permanent disk of its own.

## 1. Create the services (Vercel dashboard → Storage / Marketplace)

| Need | Use | Env var it sets |
|---|---|---|
| PostgreSQL 16 | Neon (or Supabase) — pick the Mumbai/Singapore region | `DATABASE_URL` |
| Redis | Upstash Redis | `REDIS_URL` (use the `rediss://` URL) |
| Photo uploads | Vercel Blob | `BLOB_READ_WRITE_TOKEN` |

The database must allow the `pg_trgm` extension (Neon and Supabase both do). The first migration creates it.

## 2. Import the project

1. Push the code to GitHub, then in Vercel: **Add New → Project → import the repo**.
2. Framework: Next.js (detected). Leave the build command alone — `vercel.json` runs
   `prisma migrate deploy && npm run build`, so every deploy applies new migrations first.
3. Environment variables (Settings → Environment Variables), in addition to the three above:
   - `APP_URL` — your live address, e.g. `https://imarunner.in`
   - `SESSION_SECRET` and the other required values from `.env.example`
   - `CRON_SECRET` — any long random string (e.g. `openssl rand -hex 32`)
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD` — your first admin
   - Affiliate IDs: `AMAZON_ASSOCIATE_TAG`, `FLIPKART_AFFILIATE_ID`, …
   - `ANTHROPIC_API_KEY` for the AI advisor (optional — falls back to the rules engine)
4. Deploy.

## 3. Load the catalogue once

From your computer, with the production `DATABASE_URL` and admin env vars set:

```
npx prisma db seed
```

Then sign in at `https://<your-domain>/login` with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

## Background jobs

Vercel can't keep `npm run worker` running, so `vercel.json` schedules each job through
**Vercel Cron**, calling `/api/cron/<JOB>` (protected by `CRON_SECRET`; jobs switched off in
/admin/jobs are skipped). Admins can still run any job by hand from /admin/jobs.

The schedules in `vercel.json` run **once a day**, which works on the Hobby plan. On **Pro** you
can make them more frequent, e.g.:

| Job | Pro schedule |
|---|---|
| PRICE_SYNC | `0 */5 * * *` |
| STOCK_SYNC | `30 */5 * * *` |
| PRICE_ALERTS | `10 * * * *` |
| SCHEDULED_PUBLISH | `*/5 * * * *` |
| EMAIL_DISPATCH | `*/2 * * * *` |

Each run can last up to 300 seconds (Pro). On Hobby the limit is lower, so large price syncs
may need Pro or a separate always-on worker (Railway, Render, Fly.io) running `npm run worker`
with the same env vars — if you run that worker, remove the `crons` block to avoid double runs.

## Region

`vercel.json` pins functions to `bom1` (Mumbai), close to Indian users. Put the database in a
nearby region too.
