# Integration setup

Integrations live in **/admin/integrations**. Each card shows the source type, endpoint, auth method, required env vars (green when set, red when missing), rate limit, sync frequency, last successful sync, 30-day reliability and last error. A source can only show **Connected** after a real successful sync or connection test. Before that it shows Not Connected, Pending approval, Configured or Error.

Generic steps:
1. Join the programme or partnership and confirm its terms allow automated use.
2. Put the secrets in `.env` or your secrets manager (never in the admin UI).
3. In the admin UI, open **Configure**, set the non-secret config (feed URL, keywords, field map), then tick **Terms reviewed**.
4. Click **Test connection**, then **Run discovery** and **Run price sync**.

## Earning from day one: tagged "Check price" links
Every shoe page, the "Shoe of the week" spotlight, AI advisor results and the mobile buy bar link to each retailer's live search results for that exact model through `/go/r/<retailer>?g=<slug>`. That route records the click in `affiliate_clicks` (`kind = search`) and adds your attribution server-side:

| Retailer | Env var | Result |
|---|---|---|
| Amazon.in | `AMAZON_ASSOCIATE_TAG=yourstore-21` | `…amazon.in/s?k=<model>&tag=yourstore-21` |
| Flipkart | `FLIPKART_AFFILIATE_ID=yourid` | `…flipkart.com/search?q=<model>&affid=yourid` |
| Myntra / AJIO / Tata CLiQ | `AFFILIATE_WRAP_MYNTRA` etc. = network wrapper containing `{url}` | wrapped deep link |

No prices are shown for these links. Prices still come only from the APIs and feeds below. **/admin/integrations** shows which retailers are currently tagged.

## Official brand stores
Every shoe page has a "<Brand> official" button (`/go/b/<brand>?g=<slug>`), and brand pages have a "Shop the official store" button. Nike and adidas link to their India store search for the exact model; the other brands link to their official site. To earn on these, join each brand's programme through an affiliate network (adidas India, Puma India, ASICS India, Skechers, Decathlon and others run programmes on networks such as Admitad, Cuelinks and INRDeals). Then set `AFFILIATE_WRAP_BRAND_<SLUG>` to the network's deep-link template containing `{url}`. Clicks are recorded as `kind = brand`.

## Real product images & exact product links (no API needed)
Use **/admin/images**. It lists every shoe still missing an original photo. For each one:
- **Find on Amazon / Flipkart** opens the exact-model search with your tag.
- **Add link + photo** takes the SiteStripe short link and the official image URL.
- **Bulk import** accepts a CSV; *Download template* pre-fills every shoe still missing a photo, with columns `slug, retailer, affiliate_url, image_url, product_url`.

Shoes without an original photo show a typographic brand card, never an illustration or a stock photo of a different shoe.
On **/admin/products/:id → Retailer listings → + Link product**, paste:
- the **affiliate link**: Amazon SiteStripe → *Text* → short link (`amzn.to/…`), or a Flipkart affiliate link;
- optionally the **canonical product URL** (`amazon.in/dp/ASIN`), used for de-duplication;
- optionally the **official image URL**: Amazon SiteStripe → *Image* → the `m.media-amazon.com` src, or a Flipkart `rukminim` image.

The listing goes live immediately. The image becomes the shoe's product photo everywhere (cards, shoe page, spotlight) with a credit line, and "View product" uses your exact affiliate link. Images are accepted only from retailer CDNs, and links only from the retailer's allowed domains. Once PA-API or the Flipkart API is connected, prices and images on these listings refresh automatically.

## Amazon India: Product Advertising API 5.0
- Requires an approved Amazon Associates account with PA-API access (Amazon grants access after qualifying sales).
- Env vars: `AMAZON_PAAPI_ACCESS_KEY`, `AMAZON_PAAPI_SECRET_KEY`, `AMAZON_PAAPI_PARTNER_TAG` (e.g. `yourtag-21`).
- Config (optional): `{"keywords": ["Nike running shoes", "ASICS running shoes"], "host": "webservices.amazon.in", "region": "eu-west-1"}`.
- Rate: about 1 request/second initially; the source is seeded at 55/min. Signing is SigV4, implemented in `lib/connectors/amazon.ts`.
- **Automatic images:** every product-discovery run also searches Amazon for shoes that still have no photo (20 per run by default, rotating daily so every shoe is covered; change with `{"imageSearchBatch": 40}` in the source config). Results go through the normal identity matching and approval rules, so a photo only appears once its listing is matched to the exact shoe. Price syncs refresh image links too, because Amazon requires PA-API content to stay current. Images are shown from Amazon's own servers, never copied.
- Amazon may migrate PA-API to a newer API. The connector is isolated, so only `amazon.ts` would need to change.

## Flipkart Affiliate API
- Env vars: `FLIPKART_AFFILIATE_ID`, `FLIPKART_AFFILIATE_TOKEN` (from the Flipkart affiliate dashboard).
- Config: `{"keywords": ["running shoes men", "running shoes women"], "resultCount": 10}`.

## Myntra, AJIO, Tata CLiQ, Decathlon and brand stores: product feeds
These retailers are usually reached through affiliate networks or direct partnerships that provide product feeds.
- Config: `{"url": "https://partner.example.com/feed.csv", "format": "csv", "authEnvKey": "FEED_MYNTRA_TOKEN", "authHeader": "Authorization", "authPrefix": "Bearer "}`.
- Default columns follow Google Merchant naming: `id, title, brand, link, affiliate_link, image_link, price (MRP), sale_price, currency, availability, size (| separated), color, description, release_date, release_status, gender, weight_g, heel_stack_mm, forefoot_stack_mm, drop_mm, midsole, outsole, upper`. Different column names can be mapped with `fieldMap`, e.g. `{"fieldMap": {"id": "sku", "price": "mrp", "link": "product_url"}}`. JSON feeds use `itemsPath` (e.g. `"data.products"`).
- Add every domain used in listing or affiliate URLs to the retailer's **allowed domains**.

## Brand catalogue feeds & newsrooms
- Brand catalogue feeds (`<brand>-catalogue-feed`) use the same PRODUCT_FEED connector with spec columns. They drive spec-change detection, release status, discontinuations and colourways.
- Brand newsrooms (`<brand>-newsroom`) use the RSS connector: `{"urls": ["https://news.brand.com/rss"], "includeKeywords": ["running", "launch"]}`. Announcements create *announced* drafts that need approval.
- No brand is scraped. If a brand offers no authorised feed, use **/admin/discovery → Manual import**.

## Email (SMTP)
Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`. Any provider works (AWS SES SMTP, Postmark, SendGrid…). Until SMTP is set, verification and reset links are printed to the server log in development.

## Google sign-in
Create an OAuth 2.0 *Web* client in Google Cloud and set the authorised redirect URI to `${APP_URL}/api/auth/google/callback`. Then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

## AI advisor summary (Anthropic)
Set `ANTHROPIC_API_KEY` to add a short plain-language summary written by Claude (`claude-opus-5-5`, low effort, server-side refusal fallbacks enabled). It only receives the already-ranked database products, and a summary that names any catalogue shoe outside the results is discarded. Ranking works without the key.

## Affiliate conversions (revenue analytics)
Networks report conversions in their own dashboards. Import those reports into `affiliate_conversions` (`retailerId, externalRef, amount, commission, occurredAt`). Analytics shows revenue only from imported rows and never estimates it.

## PostHog / Sentry / S3
`NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST` let you add PostHog alongside the built-in first-party analytics. `SENTRY_DSN` is reserved for error tracking (see DEPLOYMENT.md). `S3_BUCKET` switches uploads to object storage once the adapter in `lib/storage.ts` is enabled.
