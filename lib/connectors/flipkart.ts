/**
 * Flipkart Affiliate API.
 * Env: FLIPKART_AFFILIATE_ID, FLIPKART_AFFILIATE_TOKEN
 */
import type { DataSource } from "@prisma/client";
import { ConnectorError, type Connector, type ConnectorContext, type NormalizedItem } from "./types";

const BASE = "https://affiliate-api.flipkart.net/affiliate/1.0";
const cfg = (s: DataSource) => (s.config ?? {}) as { keywords?: string[]; resultCount?: number };

interface FkProduct {
  productBaseInfoV1?: {
    productId: string;
    title: string;
    productBrand?: string;
    productUrl?: string;
    imageUrls?: Record<string, string>;
    maximumRetailPrice?: { amount: number; currency: string };
    flipkartSpecialPrice?: { amount: number; currency: string };
    flipkartSellingPrice?: { amount: number; currency: string };
    inStock?: boolean;
    attributes?: { size?: string; color?: string };
    productDescription?: string;
  };
}

export function mapFlipkart(p: FkProduct): NormalizedItem | null {
  const b = p.productBaseInfoV1;
  if (!b) return null;
  const price = b.flipkartSpecialPrice ?? b.flipkartSellingPrice;
  const url = b.productUrl ?? null;
  return {
    kind: "product",
    externalId: b.productId,
    title: b.title,
    brand: b.productBrand ?? null,
    url: url ? url.split("?")[0] : null,
    affiliateUrl: url,
    imageUrl: b.imageUrls ? Object.values(b.imageUrls).pop() ?? null : null,
    price: price?.amount ?? null,
    mrp: b.maximumRetailPrice?.amount ?? null,
    currency: price?.currency ?? b.maximumRetailPrice?.currency ?? null,
    inStock: b.inStock ?? null,
    sizes: b.attributes?.size ? b.attributes.size.split(",").map((s) => s.trim()) : [],
    colourway: b.attributes?.color ?? null,
    description: b.productDescription ?? null,
  };
}

async function get(ctx: ConnectorContext, path: string) {
  const res = await ctx.fetch(`${BASE}${path}`, {
    headers: { "Fk-Affiliate-Id": process.env.FLIPKART_AFFILIATE_ID!, "Fk-Affiliate-Token": process.env.FLIPKART_AFFILIATE_TOKEN! },
  });
  if (!res.ok) throw new ConnectorError(`Flipkart API ${path.split("?")[0]} HTTP ${res.status}`, res.status >= 500, res.status);
  return res.json() as Promise<{ products?: FkProduct[]; productBaseInfoV1?: FkProduct["productBaseInfoV1"] }>;
}

export const flipkartConnector: Connector = {
  kind: "FLIPKART_AFFILIATE",
  requiredEnv: () => ["FLIPKART_AFFILIATE_ID", "FLIPKART_AFFILIATE_TOKEN"],
  requiredConfig: () => [],
  capabilities: { discovery: true, offers: true, announcements: false },
  async healthCheck(ctx) {
    const j = await get(ctx, `/search.json?query=${encodeURIComponent("running shoes")}&resultCount=1`);
    return { ok: true, message: `Flipkart API reachable (${j.products?.length ?? 0} result)` };
  },
  async discover(ctx) {
    const c = cfg(ctx.source);
    const out: NormalizedItem[] = [];
    for (const q of c.keywords ?? ["running shoes men", "running shoes women"]) {
      const j = await get(ctx, `/search.json?query=${encodeURIComponent(q)}&resultCount=${c.resultCount ?? 10}`);
      for (const p of j.products ?? []) { const m = mapFlipkart(p); if (m) out.push(m); }
    }
    return out;
  },
  async fetchOffers(ctx, reqs) {
    const out: NormalizedItem[] = [];
    for (const r of reqs) {
      const j = await get(ctx, `/product.json?id=${encodeURIComponent(r.externalId)}`);
      const m = mapFlipkart({ productBaseInfoV1: j.productBaseInfoV1 });
      if (m) out.push(m);
    }
    return out;
  },
};
