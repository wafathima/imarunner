import { getCurrentUser } from "@/lib/auth/session";
import { reviewStats } from "@/lib/community";

/**
 * GET /api/reviews/stats?ids=a,b,c — live helpful/comment counts for published reviews, plus whether the viewer
 * liked or wrote each one. Shoe pages are ISR-cached, so cards refresh their numbers from here. Never cached.
 */
export async function GET(req: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter((x) => /^[a-z0-9]{10,40}$/i.test(x)).slice(0, 100);
  if (!ids.length) return Response.json({ ok: true, data: [] }, { headers });
  const u = await getCurrentUser().catch(() => null);
  return Response.json({ ok: true, data: await reviewStats(ids, u?.id) }, { headers });
}
