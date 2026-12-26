/**
 * Retailer deep links with affiliate attribution.
 *
 * Without a product-level API, we link to the retailer's own search results for the exact
 * generation name — the standard, programme-permitted way to send traffic with an affiliate
 * tag. No price is shown for these links (prices come only from verified API/feed data).
 *
 *  Amazon Associates:  AMAZON_ASSOCIATE_TAG  (e.g. "yourstore-21")      → &tag=
 *  Flipkart Affiliate: FLIPKART_AFFILIATE_ID (e.g. "yourid")            → &affid=
 *  Myntra / AJIO / Tata CLiQ / Decathlon: AFFILIATE_WRAP_<SLUG> — a link-wrapper template
 *  from your affiliate network (EarnKaro, Cuelinks, vCommission, Admitad…) containing {url},
 *  e.g. "https://linksredirect.com/?pub_id=123&url={url}". Without it the plain link is used.
 */
export interface RetailerLinkDef {
  slug: string;
  name: string;
  short: string;
  search: (q: string) => string;
  color: string;
}

export const RETAILER_LINKS: RetailerLinkDef[] = [
  { slug: "amazon-in", name: "Amazon.in", short: "Amazon", color: "#ff9900", search: (q) => `https://www.amazon.in/s?k=${encodeURIComponent(q)}&i=shoes` },
  { slug: "flipkart", name: "Flipkart", short: "Flipkart", color: "#2874f0", search: (q) => `https://www.flipkart.com/search?q=${encodeURIComponent(q)}` },
  { slug: "myntra", name: "Myntra", short: "Myntra", color: "#ff3f6c", search: (q) => `https://www.myntra.com/${encodeURIComponent(q.toLowerCase().replace(/\s+/g, "-"))}` },
  { slug: "ajio", name: "AJIO", short: "AJIO", color: "#2c4152", search: (q) => `https://www.ajio.com/search/?text=${encodeURIComponent(q)}` },
  { slug: "tata-cliq", name: "Tata CLiQ", short: "Tata CLiQ", color: "#da1c5c", search: (q) => `https://www.tatacliq.com/search/?searchCategory=all&text=${encodeURIComponent(q)}` },
];

const envKey = (slug: string) => `AFFILIATE_WRAP_${slug.replace(/-/g, "_").toUpperCase()}`;

/** Build the final outbound URL (server-side only — keeps partner IDs out of page HTML). */
export function affiliateSearchUrl(slug: string, query: string): string | null {
  const def = RETAILER_LINKS.find((r) => r.slug === slug);
  if (!def) return null;
  const raw = def.search(/(running shoes|sock|insole|watch|short|tight|bottle|belt|vest|cap|band)/i.test(query) ? query : `${query} running shoes`);
  if (slug === "amazon-in" && process.env.AMAZON_ASSOCIATE_TAG) return `${raw}&tag=${encodeURIComponent(process.env.AMAZON_ASSOCIATE_TAG)}`;
  if (slug === "flipkart" && process.env.FLIPKART_AFFILIATE_ID) return `${raw}&affid=${encodeURIComponent(process.env.FLIPKART_AFFILIATE_ID)}`;
  const wrap = process.env[envKey(slug)];
  if (wrap && wrap.includes("{url}")) return wrap.replace("{url}", encodeURIComponent(raw));
  return raw;
}

/** Which retailers currently carry affiliate attribution (for the admin status panel). */
export function affiliateStatus() {
  return RETAILER_LINKS.map((r) => ({
    slug: r.slug,
    name: r.name,
    tagged: r.slug === "amazon-in" ? !!process.env.AMAZON_ASSOCIATE_TAG : r.slug === "flipkart" ? !!process.env.FLIPKART_AFFILIATE_ID : !!process.env[envKey(r.slug)]?.includes("{url}"),
    envVar: r.slug === "amazon-in" ? "AMAZON_ASSOCIATE_TAG" : r.slug === "flipkart" ? "FLIPKART_AFFILIATE_ID" : envKey(r.slug),
  }));
}

/**
 * Official brand stores (India sites where available). Search templates are used only where
 * the URL format is stable and verified; otherwise we link to the brand's official India site.
 * Affiliate: AFFILIATE_WRAP_BRAND_<SLUG> = network wrapper containing {url}
 * (e.g. Admitad/Cuelinks/INRDeals programmes for adidas India, Puma India, ASICS India, Skechers, Decathlon).
 */
const BRAND_SEARCH: Record<string, (q: string) => string> = {
  nike: (q) => `https://www.nike.com/in/w?q=${encodeURIComponent(q)}`,
  adidas: (q) => `https://www.adidas.co.in/search?q=${encodeURIComponent(q)}`,
  // Shopify stores — /search?q= is built into every Shopify storefront.
  impakto: (q) => `https://impakto.in/search?q=${encodeURIComponent(q)}`,
  "red-tape": (q) => `https://redtape.com/search?q=${encodeURIComponent(q)}`,
  yoho: (q) => `https://yoholife.in/search?q=${encodeURIComponent(q)}`,
};

/** True when the brand has an official destination we can send runners to. */
export const hasBrandStore = (brandSlug: string, officialUrl: string | null) => !!(BRAND_SEARCH[brandSlug] || officialUrl);

export function brandStoreUrl(brandSlug: string, officialUrl: string | null, query: string): string | null {
  const raw = BRAND_SEARCH[brandSlug]?.(query) ?? officialUrl;
  if (!raw) return null;
  const wrap = process.env[`AFFILIATE_WRAP_BRAND_${brandSlug.replace(/-/g, "_").toUpperCase()}`];
  return wrap && wrap.includes("{url}") ? wrap.replace("{url}", encodeURIComponent(raw)) : raw;
}
