import { authed, handler, ok } from "@/lib/api";
import { deleteOwnComment } from "@/lib/community";

/** DELETE — remove your own comment. */
export const DELETE = handler(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authed();
  const { id } = await params;
  return ok(await deleteOwnComment(id, u.id));
});
