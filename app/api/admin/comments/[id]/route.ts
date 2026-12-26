import { z } from "zod";
import { authorize, handler, ok, parseBody } from "@/lib/api";
import { audit } from "@/lib/audit";
import { moderateComment } from "@/lib/community";
import { COMMENT_ACTIONS } from "../../reviews/moderation";

/** POST { action: hide|unhide|delete|resolve_reports } */
export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("reviews.moderate");
  const { id } = await params;
  const b = await parseBody(req, z.object({ action: z.enum(COMMENT_ACTIONS) }));
  const r = await moderateComment(id, b.action);
  await audit(u.id, `comment.${b.action}`, "review_comment", id, r.before, r.after);
  return ok(r.after);
});
