import { authorize, handler, ok, parseBody } from "@/lib/api";
import { bulkModerateReviews, bulkReviewSchema } from "../moderation";

/** POST /api/admin/reviews/bulk { ids: string[] (max 100), action: approve|reject|resolve_reports, note? } */
export const POST = handler(async (req: Request) => {
  const u = await authorize("reviews.moderate");
  const b = await parseBody(req, bulkReviewSchema);
  return ok(await bulkModerateReviews(u, b));
});
