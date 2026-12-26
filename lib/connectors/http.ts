import type { DataSource } from "@prisma/client";
import { rateLimit } from "../rate-limit";
import { appUrl } from "../env";
import { ConnectorError } from "./types";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Polite HTTP client for connectors: per-source rate limiting, timeouts, Retry-After
 * handling for 429/503 and exponential backoff on transient errors. It identifies itself
 * honestly and never attempts to evade bot protection — a 401/403 is surfaced as an error.
 */
export function makeFetch(source: Pick<DataSource, "key" | "rateLimitPerMinute">, opts: { maxRetries?: number; timeoutMs?: number } = {}) {
  const { maxRetries = 3, timeoutMs = 20000 } = opts;
  return async function politeFetch(url: string, init: RequestInit = {}): Promise<Response> {
    for (let attempt = 0; ; attempt++) {
      // wait for a rate-limit slot
      for (let i = 0; i < 30; i++) {
        const r = await rateLimit(`src:${source.key}`, Math.max(1, source.rateLimitPerMinute), 60);
        if (r.allowed) break;
        await sleep(Math.min(r.retryAfter, 5) * 1000);
      }
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), timeoutMs);
      let res: Response;
      try {
        res = await fetch(url, {
          ...init,
          signal: ctrl.signal,
          headers: { "User-Agent": `ImARunnerBot/1.0 (+${appUrl()}/about)`, Accept: "application/json, text/csv, application/xml, */*", ...(init.headers || {}) },
        });
      } catch (e) {
        clearTimeout(t);
        if (attempt < maxRetries) { await sleep(1000 * 2 ** attempt); continue; }
        throw new ConnectorError(`Network error for ${new URL(url).host}: ${(e as Error).message}`, true);
      }
      clearTimeout(t);
      if (res.status === 429 || res.status === 503) {
        const ra = Number(res.headers.get("retry-after"));
        if (attempt < maxRetries) { await sleep(Math.min(Number.isFinite(ra) && ra > 0 ? ra * 1000 : 2000 * 2 ** attempt, 60000)); continue; }
        throw new ConnectorError(`Rate limited by ${new URL(url).host} (HTTP ${res.status})`, true, res.status);
      }
      if (res.status >= 500 && attempt < maxRetries) { await sleep(1000 * 2 ** attempt); continue; }
      if (res.status === 401 || res.status === 403) throw new ConnectorError(`Access denied by ${new URL(url).host} (HTTP ${res.status}). Check credentials / programme approval.`, false, res.status);
      return res;
    }
  };
}
