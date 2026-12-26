import { z } from "zod";
import { authed, handler, limit, ok } from "@/lib/api";
import { toggleReviewLike } from "@/lib/community";

/** POST { liked?: boolean } — like / unlike a review. Without a body it toggles. */
export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  await limit(req, "like", 120, 600);
  const u = await authed();
  const { id } = await params;
  const b = z.object({ liked: z.boolean().optional() }).parse(await req.json().catch(() => ({})));
  return ok(await toggleReviewLike(id, u.id, b.liked));
});
