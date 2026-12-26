# Administration guide

## First administrator
Either set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before `npm run db:seed`, or run:
```bash
npm run admin:create -- you@company.in "A strong password 2026" super_admin
```
Super admins can assign roles in **/admin/users**. Available roles: `editor` (CMS, reviews, SEO, analytics), `data_steward` (data approvals, catalogue, prices, jobs), `admin` (everything except user management) and `super_admin`.

## Daily workflow
1. **/admin/data-intelligence**: check the worker heartbeat, failed jobs, pending approvals and data health.
2. **/admin/approvals**: review new generations and models (open the draft and check the official page), spec changes (old → new diff with conflicts flagged), suspicious price changes, probable listing matches (you can pick a different generation) and announcements.
3. **/admin/reviews**: moderate pending and reported reviews, including their photos and YouTube videos (remove any single item that is not the shoe, shows someone’s face without consent or is off-topic). Use "verified purchase" only with evidence. The **comments** tab lists reported and auto-hidden comments (3 reports hide a comment) and the latest comments; you can hide, restore, dismiss reports or delete.
4. **/admin/specifications**: work through the list of missing specifications. Enter only sourced values, add the source URL and tick "verified".

## Verifying the demo catalogue
The seed ships published weight/stack/drop figures for the most popular models (`prisma/verified-specs.ts`, each with its source URL, origin `OFFICIAL`, status `VERIFIED`). Other models show "Not yet verified" for those fields. Re-apply after editing the file with `npx tsx prisma/apply-verified-specs.ts`. To verify another generation:
- Open **/admin/products/:id**, compare against the official product page, correct or confirm values, set source = Manufacturer, add the source URL, tick verified and save. A history row is written for each field.
- Set *Verification* to **Verified** in Identity & release.
- Replace the seeded description with unique copy (this helps SEO and avoids near-duplicate generation pages).

## Integrations & schedules
See [INTEGRATIONS.md](INTEGRATIONS.md). Schedules are edited in **/admin/jobs**. The worker picks up changes within a minute.

## Publishing rules
In **/admin/settings**, choose per change type whether it is applied automatically, needs approval, or needs editorial review. You can also set thresholds for genuine and major price drops, the stale-price window and match confidence.

## Content
**/admin/content**: create guides, reviews, comparisons, brand articles, technology explainers, release news, rankings and price guides. Editors without `content.publish` submit articles for editorial review. Every save creates a revision. Use *Schedule* together with a publish time.

## Audit
Every administrative action is listed in **/admin/audit-logs**, with before and after snapshots.
