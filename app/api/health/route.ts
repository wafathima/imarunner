import { prisma } from "@/lib/db";
import { getRedis } from "@/lib/redis";
import { workerHeartbeat } from "@/lib/jobs/queue";

/** GET /api/health — liveness/readiness for load balancers and uptime monitors. */
export async function GET() {
  const checks: Record<string, string> = {};
  try { await prisma.$queryRaw`SELECT 1`; checks.database = "ok"; } catch { checks.database = "down"; }
  const r = getRedis();
  try { checks.redis = r && (await r.ping()) === "PONG" ? "ok" : "not_configured"; } catch { checks.redis = "down"; }
  checks.worker = (await workerHeartbeat()).alive ? "ok" : "no_heartbeat";
  const ok = checks.database === "ok";
  return Response.json({ ok, checks, time: new Date().toISOString() }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
