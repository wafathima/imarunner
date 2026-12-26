/**
 * Generic authorised product feed (JSON or CSV) — affiliate-network feeds (Myntra, AJIO,
 * Tata CLiQ via their affiliate programmes), brand-supplied catalogue feeds and direct
 * retailer partnerships. Defaults follow Google Merchant feed column names.
 *
 * config: { url, format: "json"|"csv", itemsPath?: "products", fieldMap?: {...}, authHeader?: "Authorization", authEnvKey?: "FEED_X_TOKEN" }
 */
import type { DataSource } from "@prisma/client";
import { ConnectorError, type Connector, type ConnectorContext, type NormalizedItem } from "./types";

interface FeedConfig {
  url?: string;
  format?: "json" | "csv";
  itemsPath?: string;
  fieldMap?: Partial<Record<keyof typeof DEFAULT_MAP, string>>;
  authHeader?: string;
  authEnvKey?: string;
  authPrefix?: string;
  defaultCurrency?: string;
}

const DEFAULT_MAP = {
  id: "id", title: "title", brand: "brand", link: "link", affiliateLink: "affiliate_link", image: "image_link",
  price: "sale_price", mrp: "price", currency: "currency", availability: "availability", sizes: "size", colour: "color",
  description: "description", releaseDate: "release_date", releaseStatus: "release_status", gender: "gender",
  weightGrams: "weight_g", heelStackMm: "heel_stack_mm", forefootStackMm: "forefoot_stack_mm", dropMm: "drop_mm",
  midsoleTechnology: "midsole", outsoleMaterial: "outsole", upperMaterial: "upper",
};

const cfg = (s: DataSource) => (s.config ?? {}) as FeedConfig;

/** RFC 4180-ish CSV parser (quoted fields, escaped quotes, CRLF). */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((x) => x !== "")) rows.push(row);
  const [head, ...rest] = rows;
  if (!head) return [];
  const keys = head.map((h) => h.trim().toLowerCase());
  return rest.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])));
}

/** "12,999.00 INR" → { amount: 12999, currency: "INR" } */
export function parseMoney(v: unknown, fallbackCurrency?: string): { amount: number | null; currency: string | null } {
  if (v === null || v === undefined || v === "") return { amount: null, currency: fallbackCurrency ?? null };
  if (typeof v === "number") return { amount: v, currency: fallbackCurrency ?? null };
  const s = String(v);
  const cur = s.match(/\b([A-Z]{3})\b/)?.[1] ?? (s.includes("₹") ? "INR" : fallbackCurrency ?? null);
  const n = Number(s.replace(/[^0-9.]/g, ""));
  return { amount: Number.isFinite(n) && s.replace(/[^0-9]/g, "") !== "" ? n : null, currency: cur };
}

const getPath = (o: unknown, path?: string) => (path ? path.split(".").reduce<unknown>((a, k) => (a && typeof a === "object" ? (a as Record<string, unknown>)[k] : undefined), o) : o);

export function mapFeedRow(r: Record<string, unknown>, c: FeedConfig): NormalizedItem | null {
  const m = { ...DEFAULT_MAP, ...(c.fieldMap ?? {}) };
  const g = (k: keyof typeof DEFAULT_MAP) => { const v = r[m[k]] ?? r[m[k].toLowerCase()]; return v === undefined || v === "" ? null : v; };
  const id = g("id"), title = g("title");
  if (!id || !title) return null;
  const sale = parseMoney(g("price"), c.defaultCurrency ?? (g("currency") as string | null) ?? undefined);
  const list = parseMoney(g("mrp"), sale.currency ?? undefined);
  const price = sale.amount ?? list.amount;
  const mrp = sale.amount !== null ? list.amount : null;
  const avail = g("availability");
  const num = (k: keyof typeof DEFAULT_MAP) => { const v = g(k); const n = v === null ? NaN : Number(v); return Number.isFinite(n) ? n : undefined; };
  const specs = Object.fromEntries(
    Object.entries({ weightGrams: num("weightGrams"), heelStackMm: num("heelStackMm"), forefootStackMm: num("forefootStackMm"), dropMm: num("dropMm"), midsoleTechnology: g("midsoleTechnology") ?? undefined, outsoleMaterial: g("outsoleMaterial") ?? undefined, upperMaterial: g("upperMaterial") ?? undefined }).filter(([, v]) => v !== undefined)
  );
  const status = g("releaseStatus") ? String(g("releaseStatus")).toUpperCase() : null;
  const sizes = g("sizes");
  return {
    kind: "product",
    externalId: String(id),
    title: String(title),
    brand: (g("brand") as string) ?? null,
    url: (g("link") as string) ?? null,
    affiliateUrl: (g("affiliateLink") as string) ?? (g("link") as string) ?? null,
    imageUrl: (g("image") as string) ?? null,
    price,
    mrp,
    currency: sale.currency ?? list.currency,
    inStock: avail === null ? null : /^(in[ _]?stock|true|yes|1|available)$/i.test(String(avail)),
    sizes: Array.isArray(sizes) ? sizes.map(String) : sizes ? String(sizes).split(/[|;,]/).map((s) => s.trim()).filter(Boolean) : [],
    colourway: (g("colour") as string) ?? null,
    description: (g("description") as string) ?? null,
    releaseDate: (g("releaseDate") as string) ?? null,
    releaseStatus: status && ["ANNOUNCED", "UPCOMING", "RELEASED", "DISCONTINUED"].includes(status) ? (status as NormalizedItem["releaseStatus"]) : null,
    gender: (() => { const x = String(g("gender") ?? "").toUpperCase(); return x.startsWith("M") ? "MEN" : x.startsWith("W") || x.startsWith("F") ? "WOMEN" : x.startsWith("U") ? "UNISEX" : null; })(),
    specs: Object.keys(specs).length ? specs : undefined,
  };
}

export async function loadFeed(ctx: ConnectorContext): Promise<NormalizedItem[]> {
  const c = cfg(ctx.source);
  if (!c.url) throw new ConnectorError("Feed URL not configured", false);
  const headers: Record<string, string> = {};
  if (c.authEnvKey && process.env[c.authEnvKey]) headers[c.authHeader ?? "Authorization"] = `${c.authPrefix ?? "Bearer "}${process.env[c.authEnvKey]}`;
  const res = await ctx.fetch(c.url, { headers });
  if (!res.ok) throw new ConnectorError(`Feed HTTP ${res.status}`, res.status >= 500, res.status);
  const text = await res.text();
  const format = c.format ?? (c.url.endsWith(".csv") || res.headers.get("content-type")?.includes("csv") ? "csv" : "json");
  let rows: Record<string, unknown>[];
  if (format === "csv") rows = parseCsv(text);
  else {
    let json: unknown;
    try { json = JSON.parse(text); } catch { throw new ConnectorError("Feed is not valid JSON", false); }
    const obj = json as Record<string, unknown>;
    const arr = c.itemsPath ? getPath(json, c.itemsPath) : Array.isArray(json) ? json : obj?.products ?? obj?.items ?? obj?.data;
    if (!Array.isArray(arr)) throw new ConnectorError("Feed JSON has no item array (set itemsPath)", false);
    rows = arr as Record<string, unknown>[];
  }
  const items = rows.map((r) => mapFeedRow(r, c)).filter((x): x is NormalizedItem => !!x);
  if (rows.length && !items.length) await ctx.log("WARN", "Feed rows could not be mapped — check fieldMap", { sampleKeys: Object.keys(rows[0]) });
  return items;
}

export const feedConnector: Connector = {
  kind: "PRODUCT_FEED",
  requiredEnv: (s) => { const c = cfg(s); return c.authEnvKey ? [c.authEnvKey] : []; },
  requiredConfig: (s) => (cfg(s).url ? [] : ["url"]),
  capabilities: { discovery: true, offers: true, announcements: false },
  async healthCheck(ctx) {
    const items = await loadFeed(ctx);
    return { ok: true, message: `Feed reachable — ${items.length} items mapped` };
  },
  discover: loadFeed,
  async fetchOffers(ctx, reqs) {
    const wanted = new Set(reqs.map((r) => r.externalId));
    return (await loadFeed(ctx)).filter((i) => wanted.has(i.externalId));
  },
};
