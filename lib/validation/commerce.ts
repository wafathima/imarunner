/** Price, currency and URL validation for retailer data. Pure functions. */

export interface PriceInput {
  price: number | null | undefined;
  mrp?: number | null;
  currency?: string | null;
}

export interface PriceRules {
  allowedCurrencies: string[];
  minPrice: number;
  maxPrice: number;
  /** a drop larger than this fraction vs the previous verified price needs human review */
  suspiciousDropFraction: number;
  suspiciousRiseFraction: number;
}

export const DEFAULT_PRICE_RULES: PriceRules = {
  allowedCurrencies: ["INR"],
  minPrice: 300,
  maxPrice: 60000,
  suspiciousDropFraction: 0.6,
  suspiciousRiseFraction: 1.5,
};

export interface PriceValidation {
  valid: boolean;
  needsReview: boolean;
  issues: string[];
  price: number | null;
  mrp: number | null;
  discountPct: number | null;
  currency: string;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function validatePrice(input: PriceInput, previousPrice: number | null = null, rules: PriceRules = DEFAULT_PRICE_RULES): PriceValidation {
  const issues: string[] = [];
  const currency = (input.currency ?? "").toUpperCase().trim();
  const price = input.price === null || input.price === undefined ? null : Number(input.price);
  const mrp = input.mrp === null || input.mrp === undefined ? null : Number(input.mrp);

  if (!currency) issues.push("currency_missing");
  else if (!rules.allowedCurrencies.includes(currency)) issues.push(`currency_not_allowed:${currency}`);

  if (price === null || !Number.isFinite(price)) issues.push("price_missing");
  else {
    if (price <= 0) issues.push("price_not_positive");
    else if (price < rules.minPrice) issues.push("price_below_floor");
    if (price > rules.maxPrice) issues.push("price_above_ceiling");
  }
  if (mrp !== null) {
    if (!Number.isFinite(mrp) || mrp <= 0) issues.push("mrp_invalid");
    else if (price !== null && Number.isFinite(price) && price > mrp + 0.5) issues.push("price_exceeds_mrp");
  }

  const valid = issues.length === 0;
  let needsReview = false;
  if (valid && previousPrice && price) {
    const change = (price - previousPrice) / previousPrice;
    if (change <= -rules.suspiciousDropFraction) { needsReview = true; issues.push("suspicious_price_drop"); }
    if (change >= rules.suspiciousRiseFraction) { needsReview = true; issues.push("suspicious_price_rise"); }
  }
  const discountPct = valid && mrp && price && mrp > 0 ? round2(((mrp - price) / mrp) * 100) : null;
  return { valid, needsReview, issues, price: valid ? price : null, mrp: valid ? mrp : null, discountPct, currency: currency || "INR" };
}

export interface UrlValidation {
  valid: boolean;
  issues: string[];
  normalized: string | null;
}

export function validateUrl(raw: string | null | undefined, allowedDomains: string[] = []): UrlValidation {
  const issues: string[] = [];
  if (!raw) return { valid: false, issues: ["url_missing"], normalized: null };
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return { valid: false, issues: ["url_malformed"], normalized: null };
  }
  if (u.protocol !== "https:") issues.push("url_not_https");
  if (u.username || u.password) issues.push("url_has_credentials");
  if (raw.length > 2048) issues.push("url_too_long");
  if (allowedDomains.length) {
    const host = u.hostname.toLowerCase();
    const ok = allowedDomains.some((d) => host === d.toLowerCase() || host.endsWith(`.${d.toLowerCase()}`));
    if (!ok) issues.push(`domain_not_allowed:${host}`);
  }
  u.hash = "";
  return { valid: issues.length === 0, issues, normalized: issues.length ? null : u.toString() };
}

/** Basic product name validation used before anything reaches the catalogue. */
export function validateProductName(name: string | null | undefined): string[] {
  const issues: string[] = [];
  if (!name || !name.trim()) return ["name_missing"];
  const n = name.trim();
  if (n.length < 3) issues.push("name_too_short");
  if (n.length > 200) issues.push("name_too_long");
  if (/<[^>]+>/.test(n)) issues.push("name_contains_markup");
  if (/(https?:\/\/)/i.test(n)) issues.push("name_contains_url");
  return issues;
}
