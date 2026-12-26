import { authed, handler, limit, ok, parseBody } from "@/lib/api";
import { deleteOwnReview, ownReview, reviewInputSchema, updateOwnReview } from "@/lib/community";

type Ctx = { params: Promise<{ id: string }> };

/** GET — the author's own review (any status) for the edit form. */
export const GET = handler(async (_req: Request, { params }: Ctx) => {
  const u = await authed();
  const { id } = await params;
  return ok(await ownReview(id, u.id), { headers: { "Cache-Control": "private, no-store" } });
});

/** PATCH — edit your own review. It goes back to moderation and is hidden until approved again. */
export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  await limit(req, "review-edit", 10, 3600);
  const u = await authed();
  const { id } = await params;
  const b = await parseBody(req, reviewInputSchema);
  return ok(await updateOwnReview(id, u, b));
});

/** DELETE — remove your own review. */
export const DELETE = handler(async (req: Request, { params }: Ctx) => {
  await limit(req, "review-edit", 10, 3600);
  const u = await authed();
  const { id } = await params;
  return ok(await deleteOwnReview(id, u.id));
});
