import http from "http";
import type { AddressInfo } from "net";
import { prisma } from "@/lib/db";

/** Minimal local HTTP server standing in for an authorised partner feed. */
export async function feedServer(routes: Record<string, { status?: number; type?: string; body: string | (() => string) }>) {
  const server = http.createServer((req, res) => {
    const r = routes[req.url ?? ""];
    if (!r) { res.writeHead(404); res.end(); return; }
    res.writeHead(r.status ?? 200, { "Content-Type": r.type ?? "application/json" });
    res.end(typeof r.body === "function" ? r.body() : r.body);
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const port = (server.address() as AddressInfo).port;
  return { url: (p: string) => `http://127.0.0.1:${port}${p}`, close: () => new Promise<void>((ok) => server.close(() => ok())) };
}

export async function configureFeed(key: string, config: Record<string, unknown>, approved = true) {
  return prisma.dataSource.update({ where: { key }, data: { config: config as object, isApproved: approved, enabled: true, lastError: null, lastErrorAt: null, lastSuccessAt: null, rateLimitPerMinute: 600 } });
}
