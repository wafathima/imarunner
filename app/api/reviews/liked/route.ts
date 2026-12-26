import { getCurrentUser } from "@/lib/auth/session";
import { likedReviews } from "@/lib/community";

/** GET /api/reviews/liked?ids=a,b,c — which of these reviews the signed-in runner has liked. Never cached. */
export async function GET(req: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const u = await getCurrentUser();
  if (!u) return Response.json({ ok: true, data: [] }, { headers });
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter((x) => /^[a-z0-9]{10,40}$/i.test(x));
  return Response.json({ ok: true, data: await likedReviews(u.id, ids) }, { headers });
}
