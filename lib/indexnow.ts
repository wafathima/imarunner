import { appUrl } from "./env";

/**
 * IndexNow: tells Bing, Yandex, Seznam, Naver (and the services built on them) that pages changed,
 * so they are re-crawled in minutes instead of days. Needs INDEXNOW_KEY (8–128 letters, digits or dashes)
 * and a public https APP_URL. Google does not use IndexNow; it reads the sitemap instead.
 */
export const indexNowKey = () => {
  const k = process.env.INDEXNOW_KEY?.trim();
  return k && /^[A-Za-z0-9-]{8,128}$/.test(k) ? k : null;
};
export const indexNowReady = () => !!indexNowKey() && appUrl().startsWith("https://");

export async function submitIndexNow(paths: string[]): Promise<{ submitted: number; status?: number; skipped?: string }> {
  const key = indexNowKey();
  if (!key) return { submitted: 0, skipped: "INDEXNOW_KEY not set" };
  const base = appUrl();
  if (!base.startsWith("https://")) return { submitted: 0, skipped: "APP_URL is not a public https address" };
  const urlList = [...new Set(paths.map((p) => (p.startsWith("http") ? p : `${base}${p}`)))].slice(0, 10000);
  if (!urlList.length) return { submitted: 0 };
  try {
    const r = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(base).host, key, keyLocation: `${base}/indexnow-key.txt`, urlList }),
      signal: AbortSignal.timeout(8000),
    });
    return { submitted: r.ok ? urlList.length : 0, status: r.status };
  } catch {
    return { submitted: 0, skipped: "IndexNow did not respond" };
  }
}

/** Fire-and-forget version for request handlers: never slows down or fails the admin action. */
export function notifyIndexNow(paths: string[]) {
  if (!indexNowReady()) return;
  void submitIndexNow(paths).catch(() => undefined);
}

/** Notify IndexNow about one shoe's public page (after an admin edit, new photos or a spec change). */
export function notifyShoeChanged(generationId: string) {
  if (!indexNowReady()) return;
  void (async () => {
    const { prisma } = await import("./db");
    const g = await prisma.shoeGeneration.findUnique({ where: { id: generationId }, select: { slug: true, publishStatus: true, deletedAt: true } });
    if (g && g.publishStatus === "PUBLISHED" && !g.deletedAt) await submitIndexNow([`/shoe/${g.slug}`]);
  })().catch(() => undefined);
}
