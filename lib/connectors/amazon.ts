/**
 * Amazon Product Advertising API 5.0 (Amazon Associates, amazon.in marketplace).
 * Requires an approved Associates account with PA-API access.
 * Env: AMAZON_PAAPI_ACCESS_KEY, AMAZON_PAAPI_SECRET_KEY, AMAZON_PAAPI_PARTNER_TAG
 */
import { createHash, createHmac } from "crypto";
import type { DataSource } from "@prisma/client";
import { ConnectorError, type Connector, type ConnectorContext, type NormalizedItem } from "./types";

const RESOURCES = [
  "ItemInfo.Title", "ItemInfo.ByLineInfo", "ItemInfo.Features", "Images.Primary.Large",
  "Offers.Listings.Price", "Offers.Listings.SavingBasis", "Offers.Listings.Availability.Type",
];

const cfg = (s: DataSource) => (s.config ?? {}) as { host?: string; region?: string; marketplace?: string; keywords?: string[]; brands?: string[] };

const hmac = (k: Buffer | string, d: string) => createHmac("sha256", k).update(d).digest();
const hex = (d: string) => createHash("sha256").update(d).digest("hex");

export function signPaapi(op: "SearchItems" | "GetItems", body: string, host: string, region: string, accessKey: string, secretKey: string, now = new Date()) {
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const date = amzDate.slice(0, 8);
  const path = `/paapi5/${op.toLowerCase()}`;
  const target = `com.amazon.paapi5.v1.ProductAdvertisingAPIv1.${op}`;
  const headers: Record<string, string> = {
    "content-encoding": "amz-1.0",
    "content-type": "application/json; charset=utf-8",
    host,
    "x-amz-date": amzDate,
    "x-amz-target": target,
  };
  const signed = Object.keys(headers).sort();
  const canonical = ["POST", path, "", ...signed.map((k) => `${k}:${headers[k]}`), "", signed.join(";"), hex(body)].join("\n");
  const scope = `${date}/${region}/ProductAdvertisingAPI/aws4_request`;
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, hex(canonical)].join("\n");
  const kSigning = hmac(hmac(hmac(hmac(`AWS4${secretKey}`, date), region), "ProductAdvertisingAPI"), "aws4_request");
  const signature = createHmac("sha256", kSigning).update(toSign).digest("hex");
  headers.Authorization = `AWS4-HMAC-SHA256 Credential=${accessKey}/${scope}, SignedHeaders=${signed.join(";")}, Signature=${signature}`;
  return { url: `https://${host}${path}`, headers };
}

interface PaapiItem {
  ASIN: string;
  DetailPageURL?: string;
  ItemInfo?: { Title?: { DisplayValue?: string }; ByLineInfo?: { Brand?: { DisplayValue?: string } }; Features?: { DisplayValues?: string[] } };
  Images?: { Primary?: { Large?: { URL?: string } } };
  Offers?: { Listings?: Array<{ Price?: { Amount?: number; Currency?: string }; SavingBasis?: { Amount?: number }; Availability?: { Type?: string } }> };
}

export function mapPaapiItem(it: PaapiItem): NormalizedItem {
  const l = it.Offers?.Listings?.[0];
  return {
    kind: "product",
    externalId: it.ASIN,
    title: it.ItemInfo?.Title?.DisplayValue ?? it.ASIN,
    brand: it.ItemInfo?.ByLineInfo?.Brand?.DisplayValue ?? null,
    url: it.DetailPageURL ? it.DetailPageURL.split("?")[0] : null,
    affiliateUrl: it.DetailPageURL ?? null, // PA-API returns the tagged URL
    imageUrl: it.Images?.Primary?.Large?.URL ?? null,
    price: l?.Price?.Amount ?? null,
    mrp: l?.SavingBasis?.Amount ?? null,
    currency: l?.Price?.Currency ?? null,
    inStock: l ? l.Availability?.Type === "Now" : null,
    description: it.ItemInfo?.Features?.DisplayValues?.join(" ") ?? null,
  };
}

async function call(ctx: ConnectorContext, op: "SearchItems" | "GetItems", payload: Record<string, unknown>) {
  const c = cfg(ctx.source);
  const host = c.host ?? "webservices.amazon.in";
  const region = c.region ?? "eu-west-1";
  const body = JSON.stringify({ PartnerTag: process.env.AMAZON_PAAPI_PARTNER_TAG, PartnerType: "Associates", Marketplace: c.marketplace ?? "www.amazon.in", Resources: RESOURCES, ...payload });
  const { url, headers } = signPaapi(op, body, host, region, process.env.AMAZON_PAAPI_ACCESS_KEY!, process.env.AMAZON_PAAPI_SECRET_KEY!);
  const res = await ctx.fetch(url, { method: "POST", headers, body });
  const json = (await res.json().catch(() => ({}))) as { SearchResult?: { Items?: PaapiItem[] }; ItemsResult?: { Items?: PaapiItem[] }; Errors?: Array<{ Code: string; Message: string }> };
  if (!res.ok && !json.SearchResult && !json.ItemsResult) {
    const err = json.Errors?.[0];
    throw new ConnectorError(`PA-API ${op} failed: ${err?.Code ?? res.status} ${err?.Message ?? ""}`, res.status >= 500 || err?.Code === "TooManyRequests", res.status);
  }
  return (json.SearchResult?.Items ?? json.ItemsResult?.Items ?? []).map(mapPaapiItem);
}

export const amazonConnector: Connector = {
  kind: "AMAZON_PAAPI",
  requiredEnv: () => ["AMAZON_PAAPI_ACCESS_KEY", "AMAZON_PAAPI_SECRET_KEY", "AMAZON_PAAPI_PARTNER_TAG"],
  requiredConfig: () => [],
  capabilities: { discovery: true, offers: true, announcements: false },
  async healthCheck(ctx) {
    const items = await call(ctx, "SearchItems", { Keywords: "running shoes", SearchIndex: "Shoes", ItemCount: 1 });
    return { ok: true, message: `PA-API reachable (${items.length} item returned)` };
  },
  async discover(ctx) {
    const c = cfg(ctx.source);
    const queries = c.keywords?.length ? c.keywords : (c.brands ?? ["Nike", "ASICS", "Adidas", "Puma", "New Balance", "Brooks", "HOKA", "Saucony", "Skechers", "Reebok", "Red Tape", "Yoho", "Cult", "Impakto"]).map((b) => `${b} running shoes`);
    const out: NormalizedItem[] = [];
    for (const q of queries) {
      for (const page of [1, 2]) {
        const items = await call(ctx, "SearchItems", { Keywords: q, SearchIndex: "Shoes", ItemCount: 10, ItemPage: page });
        out.push(...items);
        if (items.length < 10) break;
      }
      await ctx.log("DEBUG", `Searched "${q}"`, { total: out.length });
    }
    return out;
  },
  async searchProducts(ctx, queries) {
    const out: NormalizedItem[] = [];
    for (const q of queries) out.push(...(await call(ctx, "SearchItems", { Keywords: q, SearchIndex: "Shoes", ItemCount: 5 })));
    return out;
  },
  async fetchOffers(ctx, reqs) {
    const out: NormalizedItem[] = [];
    for (let i = 0; i < reqs.length; i += 10) {
      out.push(...(await call(ctx, "GetItems", { ItemIds: reqs.slice(i, i + 10).map((r) => r.externalId) })));
    }
    return out;
  },
};
