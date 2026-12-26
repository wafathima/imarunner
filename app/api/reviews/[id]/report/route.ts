import { ApiError, authed, handler, limit, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { notifyAdmins } from "@/lib/notify";
import { formatReport, reportInputSchema } from "@/lib/community";

/** POST { reason: spam|offensive|fake|off_topic|personal_info|other, details? } (free-text reason still accepted). */
export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  await limit(req, "report", 20, 3600);
  const u = await authed();
  const { id } = await params;
  const reason = formatReport(await parseBody(req, reportInputSchema));
  const r = await prisma.review.findUnique({ where: { id }, select: { userId: true, status: true, deletedAt: true } });
  if (!r || r.deletedAt || r.status !== "APPROVED") throw new ApiError(404, "not_found", "Review not found");
  if (r.userId === u.id) throw new ApiError(422, "own_review", "You can't report your own review");
  await prisma.reviewReport.upsert({ where: { reviewId_userId: { reviewId: id, userId: u.id } }, create: { reviewId: id, userId: u.id, reason }, update: { reason } });
  const count = await prisma.reviewReport.count({ where: { reviewId: id, resolved: false } });
  await prisma.review.update({ where: { id }, data: { reportCount: count } });
  await notifyAdmins("admin.review_reported", "A review was reported", reason, { link: "/admin/reviews?tab=reported", email: false, dedupeKey: `${id}:${u.id}` });
  return ok({ reported: true });
});
