# Data provenance, demo data & privacy

## Provenance labels (shown in the UI)
| Origin | Meaning |
|---|---|
| `DEMO_SEED` | Legacy placeholder. The seed now clears unsourced numeric values and relabels classifications as `EDITORIAL`; none remain in a fresh install |
| `OFFICIAL` | Manufacturer catalogue, product page or press release |
| `RETAILER` | Retailer API or affiliate feed |
| `LAB` | Lab measurement |
| `EDITORIAL` | Editorial assessment, never presented as a measurement |
| `USER` | Aggregated user reviews |
| `MANUAL` | Admin entry (with source URL) |

Verification status (`VERIFIED`, `PENDING`, `UNVERIFIED`, `CONFLICT`) is stored per field (`specification_sources`) and per generation.

## What the seed contains — and does not
- **Contains:** 17 brands, 10 categories, 10 retailers, 26 data sources (all Not Connected), 73 shoe generations across all brands (daily, neutral, stability, racing, trail, budget, premium), with lineage links between generations. Spec fields are limited to commonly published manufacturer facts (e.g. drop, midsole technology, plate type, intended use); uncertain fields are left blank. There are 5 original educational guides.
- **Does not contain:** prices, stock, retailer listings, reviews, ratings, analytics, users (other than the admin you configure), or product photos. Shoe images are generated illustrations, clearly labelled, until licensed images are attached.

## Privacy (India DPDP Act 2023)
- Purpose-limited collection, with marketing consent recorded separately (`marketingConsentAt`) and double opt-in for the newsletter.
- Data access: `/settings → Download my data` (`GET /api/me/export`). Erasure: `/settings → Delete account` (personal data removed, reviews anonymised).
- IP addresses are stored only as HMAC hashes. Analytics uses a per-tab random session key (no tracking cookies).
- Retention: expired sessions are purged daily, analytics events after 13 months, email logs after 90 days, empty housekeeping job rows after 7 days.
- The privacy policy and terms are **templates** and must be reviewed by counsel before launch.
