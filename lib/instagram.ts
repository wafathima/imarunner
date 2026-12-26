/**
 * Instagram → I’m a Runner mirror. The account owner publishes on Instagram; I’m a Runner reads the account's own
 * posts through the official Instagram API (Instagram Login, `instagram_business_basic`) and shows them on
 * the site, linking any shoes mentioned in the caption. Read-only: I’m a Runner never posts or scrapes.
 *
 * Env: INSTAGRAM_ACCESS_TOKEN (long-lived user token, server-only), optional INSTAGRAM_HANDLE (display),
 * optional INSTAGRAM_API_VERSION (default v22.0).
 */
import { prisma } from "./db";
import { storeImage } from "./storage";
import { makeFetch } from "./connectors/http";
import { ConnectorError } from "./connectors/types";

export const IG_GRAPH = "https://graph.instagram.com";
const apiVersion = () => process.env.INSTAGRAM_API_VERSION || "v22.0";
export const instagramHandle = () => (process.env.INSTAGRAM_HANDLE || "").replace(/^@/, "").trim() || null;

export interface IgMedia {
  id: string; caption?: string; media_type: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM" | string; media_url?: string; thumbnail_url?: string;
  permalink: string; timestamp: string; children?: { data: { media_type: string; media_url?: string; thumbnail_url?: string }[] };
}

/** The image to show for a post: photo, video cover, or first carousel item. */
export function displayImage(m: IgMedia): string | null {
  if (m.media_type === "VIDEO") return m.thumbnail_url ?? null;
  if (m.media_type === "CAROUSEL_ALBUM") {
    const c = m.children?.data?.[0];
    if (c) return (c.media_type === "VIDEO" ? c.thumbnail_url : c.media_url) ?? m.media_url ?? null;
  }
  return m.media_url ?? null;
}

const norm = (s: string) => ` ${s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim()} `;
const compact = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");

/**
 * Find catalogue shoes named in a caption — "Nike Pegasus 41", "pegasus 41" or "#pegasus41".
 * Whole-word matching, so "Pegasus 4" never matches "Pegasus 41"; very short names are ignored.
 */
export function matchShoes(caption: string | null | undefined, gens: { id: string; name: string; fullName: string }[]): string[] {
  if (!caption) return [];
  const text = norm(caption);
  const tags = new Set([...caption.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((m) => compact(m[1])));
  // A name only counts if it's distinctive: it has a generation number, or is long enough not to be an everyday word.
  const distinctive = (s: string) => /\d/.test(s) || s.trim().length >= 10;
  const hits = gens.filter((g) => {
    const phrases = [norm(g.fullName), norm(g.name)].filter(distinctive);
    const tagForms = [compact(g.name), compact(g.fullName)].filter(distinctive);
    return phrases.some((p) => text.includes(p)) || tagForms.some((t) => tags.has(t));
  });
  // If both "Pegasus 41" and a shorter overlapping name matched, keep only the more specific one.
  return hits.filter((g) => !hits.some((o) => o !== g && norm(o.name).includes(norm(g.name)) && o.name.length > g.name.length)).map((g) => g.id);
}

export function instagramConfigured() { return !!process.env.INSTAGRAM_ACCESS_TOKEN; }

/** Honest connection status for the admin UI — based on configuration and the last real sync. */
export async function instagramStatus() {
  const last = await prisma.syncJob.findFirst({ where: { jobType: "INSTAGRAM_SYNC", status: { in: ["SUCCEEDED", "FAILED", "PARTIAL"] } }, orderBy: { createdAt: "desc" } });
  const lastOk = await prisma.syncJob.findFirst({ where: { jobType: "INSTAGRAM_SYNC", status: "SUCCEEDED" }, orderBy: { createdAt: "desc" } });
  if (!instagramConfigured()) return { state: "NOT_CONNECTED" as const, label: "Not connected", detail: "Set INSTAGRAM_ACCESS_TOKEN on the server to start syncing.", last, lastOk };
  if (!last) return { state: "CONFIGURED" as const, label: "Configured", detail: "Token set — waiting for the first sync.", last, lastOk };
  if (last.status === "FAILED") return { state: "ERROR" as const, label: "Error", detail: last.errorMessage ?? "Last sync failed.", last, lastOk };
  return { state: "CONNECTED" as const, label: "Connected", detail: "Syncing posts from Instagram.", last, lastOk };
}

/** Only download media from Instagram's own CDNs (never an arbitrary URL). */
export function isInstagramCdn(src: string) {
  try { const u = new URL(src); return u.protocol === "https:" && /(^|\.)(cdninstagram\.com|fbcdn\.net)$/.test(u.hostname); } catch { return false; }
}

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
const defaultFetch: Fetch = makeFetch({ key: "instagram", rateLimitPerMinute: 60 }, { maxRetries: 2, timeoutMs: 20000 });

async function igGet<T>(f: Fetch, path: string, token: string): Promise<T> {
  let res: Response;
  const u = new URL(path.startsWith("http") ? path : `${IG_GRAPH}/${apiVersion()}${path}`);
  if (u.host !== "graph.instagram.com") throw new ConnectorError(`Unexpected Instagram API host ${u.host}`, false);
  u.searchParams.set("access_token", token); // Meta's documented way to authenticate; the URL is never logged
  try { res = await f(u.toString()); }
  catch (e) {
    if (e instanceof ConnectorError && (e.status === 401 || e.status === 403)) throw new ConnectorError("Instagram refused the access token. Create a new long-lived token and update INSTAGRAM_ACCESS_TOKEN.", false, e.status);
    throw e;
  }
  const body = await res.json().catch(() => ({})) as { error?: { message?: string; code?: number } } & T;
  if (!res.ok || body.error) {
    const code = body.error?.code;
    if (code === 190) throw new ConnectorError("Instagram access token expired or was revoked. Create a new long-lived token (or run `npm run instagram:refresh-token`) and update INSTAGRAM_ACCESS_TOKEN.", false, res.status);
    throw new ConnectorError(`Instagram API error${code ? ` ${code}` : ""}: ${body.error?.message ?? `HTTP ${res.status}`}`, res.status >= 500 || res.status === 429, res.status);
  }
  return body;
}

const FIELDS = "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,children{media_type,media_url,thumbnail_url}";

/** Latest posts from the connected account (newest first), up to `max`. */
export async function fetchRecentMedia(token: string, max = 50, f: Fetch = defaultFetch): Promise<IgMedia[]> {
  const out: IgMedia[] = [];
  let next: string | undefined = `/me/media?fields=${encodeURIComponent(FIELDS)}&limit=25`;
  while (next && out.length < max) {
    const page: { data: IgMedia[]; paging?: { next?: string } } = await igGet(f, next, token);
    out.push(...page.data);
    next = page.paging?.next;
  }
  return out.slice(0, max);
}

export interface SyncDeps { fetch?: Fetch; store?: (buf: Buffer) => Promise<{ url: string }>; token?: string }

/**
 * Mirror the latest posts: new posts are added (image copied to our storage, because Instagram media URLs
 * expire), edited captions are updated, and posts deleted on Instagram disappear from the site.
 */
export async function syncInstagram(deps: SyncDeps = {}, log: (level: "INFO" | "WARN", msg: string) => Promise<unknown> | void = () => undefined) {
  const token = deps.token ?? process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!token) return { configured: false, processed: 0, created: 0, updated: 0, removed: 0, errors: 0 };
  const f = deps.fetch ?? defaultFetch;
  const store = deps.store ?? storeImage;
  const media = await fetchRecentMedia(token, 50, f);
  const gens = await prisma.shoeGeneration.findMany({ where: { publishStatus: "PUBLISHED" }, select: { id: true, name: true, fullName: true } });
  let created = 0, updated = 0, errors = 0;

  for (const m of media) {
    const existing = await prisma.socialPost.findUnique({ where: { externalId: m.id } });
    let imageUrl = existing?.imageUrl ?? null;
    if (!imageUrl) {
      const src = displayImage(m);
      if (src && isInstagramCdn(src)) {
        try {
          const r = await f(src);
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          imageUrl = (await store(Buffer.from(await r.arrayBuffer()))).url;
        } catch (e) { errors++; await log("WARN", `Could not copy image for post ${m.id}: ${(e as Error).message}`); }
      }
    }
    const data = { mediaType: m.media_type, caption: m.caption ?? null, imageUrl, permalink: m.permalink, postedAt: new Date(m.timestamp) };
    const post = existing
      ? await prisma.socialPost.update({ where: { id: existing.id }, data })
      : await prisma.socialPost.create({ data: { externalId: m.id, platform: "INSTAGRAM", ...data } });
    if (existing) { if (existing.caption !== data.caption || existing.imageUrl !== imageUrl) updated++; } else created++;
    const ids = matchShoes(m.caption, gens);
    await prisma.socialPostShoe.deleteMany({ where: { postId: post.id, generationId: { notIn: ids } } });
    if (ids.length) await prisma.socialPostShoe.createMany({ data: ids.map((generationId) => ({ postId: post.id, generationId })), skipDuplicates: true });
  }

  // Posts newer than the oldest one we fetched but no longer returned were deleted on Instagram.
  let removed = 0;
  if (media.length) {
    const oldest = new Date(Math.min(...media.map((m) => +new Date(m.timestamp))));
    const r = await prisma.socialPost.deleteMany({ where: { platform: "INSTAGRAM", postedAt: { gte: oldest }, externalId: { notIn: media.map((m) => m.id) } } });
    removed = r.count;
  }
  await log("INFO", `Instagram: ${media.length} fetched · ${created} new · ${updated} updated · ${removed} removed`);
  return { configured: true, processed: media.length, created, updated, removed, errors };
}

/** Exchange a long-lived token for a fresh one (valid ~60 days). Instagram allows this once the token is 24 h old. */
export async function refreshInstagramToken(token: string, f: Fetch = defaultFetch) {
  return igGet<{ access_token: string; expires_in: number }>(f, `${IG_GRAPH}/refresh_access_token?grant_type=ig_refresh_token`, token);
}

/** Visible posts for the public site. */
export function latestPosts(take: number, generationId?: string) {
  return prisma.socialPost.findMany({
    where: { platform: "INSTAGRAM", hidden: false, imageUrl: { not: null }, ...(generationId ? { shoes: { some: { generationId } } } : {}) },
    orderBy: { postedAt: "desc" }, take,
    include: { shoes: { include: { generation: { select: { slug: true, name: true, fullName: true } } } } },
  });
}
