import { authed, handler, limit, ok } from "@/lib/api";
import { toggleReviewLike } from "@/lib/community";

/** Legacy endpoint: marks a review helpful (idempotent like). Prefer POST /api/reviews/:id/like. */
export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  await limit(req, "like", 120, 600);
  const u = await authed();
  const { id } = await params;
  return ok(await toggleReviewLike(id, u.id, true));
});
