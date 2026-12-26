import { z } from "zod";

const ENV_KEY = /^[A-Z][A-Z0-9_]{2,63}$/;
export const integrationSchema = z.object({
  name: z.string().trim().min(3).max(120),
  type: z.enum(["BRAND_CATALOG", "RETAILER_API", "AFFILIATE_FEED", "PRESS_RSS", "THIRD_PARTY", "MANUAL"]),
  connector: z.enum(["AMAZON_PAAPI", "FLIPKART_AFFILIATE", "PRODUCT_FEED", "RSS", "MANUAL"]),
  endpoint: z.string().url().nullable().optional(),
  authMethod: z.string().max(40),
  credentialEnvKeys: z.array(z.string().regex(ENV_KEY, "Env var names only (e.g. FEED_MYNTRA_TOKEN) — never secret values")).max(10).optional(),
  config: z.record(z.unknown()).optional(),
  brandId: z.string().nullable().optional(),
  retailerId: z.string().nullable().optional(),
  rateLimitPerMinute: z.number().int().min(1).max(600).optional(),
  enabled: z.boolean().optional(),
  isApproved: z.boolean().optional(),
});

/** Reject anything that looks like a secret pasted into non-secret config. */
export function assertNoSecrets(config: unknown) {
  const s = JSON.stringify(config ?? {});
  if (/(secret|password|token|apikey|api_key)"\s*:\s*"(?![A-Z][A-Z0-9_]+")[^"]{8,}/i.test(s)) throw new Error("Config looks like it contains a secret value. Store secrets in environment variables and reference the variable name (authEnvKey).");
}

