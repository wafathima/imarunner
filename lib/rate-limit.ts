import { getRedis } from "./redis";

const memory = new Map<string, { count: number; resetAt: number }>();

/** Fixed-window rate limiter: Redis when available, in-process fallback otherwise. */
export async function rateLimit(key: string, max: number, windowSec: number): Promise<{ allowed: boolean; retryAfter: number }> {
  const r = getRedis();
  if (r && r.status === "ready") {
    const k = `rl:${key}`;
    const n = await r.incr(k);
    if (n === 1) await r.expire(k, windowSec);
    const ttl = await r.ttl(k);
    return { allowed: n <= max, retryAfter: Math.max(ttl, 1) };
  }
  const now = Date.now();
  const e = memory.get(key);
  if (!e || e.resetAt < now) {
    memory.set(key, { count: 1, resetAt: now + windowSec * 1000 });
    return { allowed: true, retryAfter: windowSec };
  }
  e.count++;
  return { allowed: e.count <= max, retryAfter: Math.ceil((e.resetAt - now) / 1000) };
}
