import { authorize, handler, ok, parseBody } from "@/lib/api";
import { bulkCommentSchema, bulkModerateComments } from "../../reviews/moderation";

/** POST /api/admin/comments/bulk { ids: string[] (max 100), action: hide|unhide|delete } */
export const POST = handler(async (req: Request) => {
  const u = await authorize("reviews.moderate");
  const b = await parseBody(req, bulkCommentSchema);
  return ok(await bulkModerateComments(u, b));
});
