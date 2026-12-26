import { z } from "zod";
import { authed, handler, limit, ok, parseBody } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { addComment, COMMENT_MAX, listComments } from "@/lib/community";

type Ctx = { params: Promise<{ id: string }> };

/** GET — visible comments, threaded one level. */
export const GET = handler(async (_req: Request, { params }: Ctx) => {
  const { id } = await params;
  const u = await getCurrentUser();
  return ok(await listComments(id, u?.id), { headers: { "Cache-Control": "private, no-store" } });
});

/** POST { body, parentId? } — comment or reply. Verified email required; links are refused. */
export const POST = handler(async (req: Request, { params }: Ctx) => {
  await limit(req, "comment", 20, 600);
  const u = await authed();
  const { id } = await params;
  const b = await parseBody(req, z.object({ body: z.string().max(COMMENT_MAX + 200), parentId: z.string().max(40).nullable().optional() }));
  const c = await addComment(id, u, b);
  return ok({ id: c.id }, 201);
});
