import IORedis from "ioredis";

const g = globalThis as unknown as { redis?: IORedis | null };

/** Shared Redis connection. Returns null when REDIS_URL is not configured. */
export function getRedis(): IORedis | null {
  if (g.redis !== undefined) return g.redis;
  const url = process.env.REDIS_URL;
  if (!url) {
    g.redis = null;
    return null;
  }
  g.redis = new IORedis(url, { maxRetriesPerRequest: null, lazyConnect: false, enableOfflineQueue: true });
  g.redis.on("error", (e) => console.error("[redis]", e.message));
  return g.redis;
}

/** Cache helper with graceful degradation when Redis is unavailable. */
export async function cached<T>(key: string, ttlSeconds: number, fn: () => Promise<T>): Promise<T> {
  const r = getRedis();
  if (r && r.status === "ready") {
    try {
      const hit = await r.get(key);
      if (hit) return JSON.parse(hit) as T;
    } catch {
      /* fall through */
    }
  }
  const value = await fn();
  if (r && r.status === "ready") {
    r.set(key, JSON.stringify(value), "EX", ttlSeconds).catch(() => undefined);
  }
  return value;
}

export async function invalidatePrefix(prefix: string) {
  const r = getRedis();
  if (!r || r.status !== "ready") return;
  const stream = r.scanStream({ match: `${prefix}*`, count: 200 });
  for await (const keys of stream) if ((keys as string[]).length) await r.del(...(keys as string[]));
}
