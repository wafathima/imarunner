import { z } from "zod";
import { authorize, handler, ok, parseBody } from "@/lib/api";
import { REVIEW_ACTIONS, moderateReview } from "../moderation";

/** POST /api/admin/reviews/:id { action: approve|reject|verify_purchase|unverify_purchase|resolve_reports, note? } */
export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("reviews.moderate");
  const { id } = await params;
  const b = await parseBody(req, z.object({ action: z.enum(REVIEW_ACTIONS), note: z.string().max(300).optional() }));
  return ok(await moderateReview(u.id, id, b.action, b.note));
});
