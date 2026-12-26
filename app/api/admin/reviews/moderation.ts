import { Prisma } from "@prisma/client";
import { z } from "zod";
import { ApiError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { can } from "@/lib/auth/permissions";
import { recomputeReviewStats } from "@/lib/ingestion/catalogue";
import { notifyUser } from "@/lib/notify";
import { moderateComment } from "@/lib/community";

/**
 * Review and comment moderation shared by the single-item routes, the bulk routes and the admin pages.
 * Bulk actions apply exactly the same side effects as single ones: status change, rating stats, author
 * notification and one audit row per item.
 */

export const REVIEW_ACTIONS = ["approve", "reject", "verify_purchase", "unverify_purchase", "resolve_reports"] as const;
export type ReviewAction = (typeof REVIEW_ACTIONS)[number];
export const BULK_REVIEW_ACTIONS = ["approve", "reject", "resolve_reports"] as const;
export const COMMENT_ACTIONS = ["hide", "unhide", "delete", "resolve_reports"] as const;
export type CommentAction = (typeof COMMENT_ACTIONS)[number];
export const BULK_COMMENT_ACTIONS = ["hide", "unhide", "delete"] as const;
export const BULK_MAX = 100;

type Actor = { id: string; permissions: readonly string[] };

export function assertModerator(actor: Actor) {
  if (!can(actor.permissions, "admin.access") || !can(actor.permissions, "reviews.moderate")) throw new ApiError(403, "forbidden", "Missing permission: reviews.moderate");
}

export const bulkReviewSchema = z.object({
  ids: z.array(z.string().min(1).max(40)).min(1).max(BULK_MAX, `At most ${BULK_MAX} items at a time`),
  action: z.enum(BULK_REVIEW_ACTIONS),
  note: z.string().trim().max(300).optional(),
});
export const bulkCommentSchema = z.object({
  ids: z.array(z.string().min(1).max(40)).min(1).max(BULK_MAX, `At most ${BULK_MAX} items at a time`),
  action: z.enum(BULK_COMMENT_ACTIONS),
});

function reviewData(action: ReviewAction, note?: string): Prisma.ReviewUpdateInput {
  return action === "approve" ? { status: "APPROVED", moderationNote: note || null }
    : action === "reject" ? { status: "REJECTED", moderationNote: note || null }
    : action === "verify_purchase" ? { verifiedPurchase: true }
    : action === "unverify_purchase" ? { verifiedPurchase: false }
    : { reportCount: 0 };
}

type ReviewWithGen = Prisma.ReviewGetPayload<{ include: { generation: { select: { slug: true; fullName: true } } } }>;

async function afterReviewChange(actorId: string, r: ReviewWithGen, after: { status: string; verifiedPurchase: boolean }, action: ReviewAction, note?: string) {
  if (action === "approve" || action === "reject") {
    await notifyUser(r.userId, "review", action === "approve" ? "Your review is live" : "Your review wasn't published",
      action === "approve" ? `Thanks for reviewing the ${r.generation.fullName}.` : `Your review of the ${r.generation.fullName} didn't meet our guidelines.${note ? ` Note: ${note}` : ""}`,
      { link: action === "approve" ? `/shoe/${r.generation.slug}#reviews` : "/my-reviews", dedupeKey: `review:${r.id}:${action}` });
  }
  await audit(actorId, `review.${action}`, "review", r.id, { status: r.status, verifiedPurchase: r.verifiedPurchase }, { status: after.status, verifiedPurchase: after.verifiedPurchase, note });
}

/** One review (used by POST /api/admin/reviews/:id). */
export async function moderateReview(actorId: string, id: string, action: ReviewAction, note?: string) {
  const r = await prisma.review.findUnique({ where: { id }, include: { generation: { select: { slug: true, fullName: true } } } });
  if (!r) throw new ApiError(404, "not_found", "Review not found");
  const after = await prisma.$transaction(async (tx) => {
    if (action === "resolve_reports") await tx.reviewReport.updateMany({ where: { reviewId: id, resolved: false }, data: { resolved: true } });
    return tx.review.update({ where: { id }, data: reviewData(action, note) });
  });
  await recomputeReviewStats(r.generationId);
  await afterReviewChange(actorId, r, after, action, note);
  return after;
}

/** Many reviews at once: one transaction for the status changes, then stats, notifications and audit rows per review. */
export async function bulkModerateReviews(actor: Actor, input: z.infer<typeof bulkReviewSchema>) {
  assertModerator(actor);
  const { action, note } = bulkReviewSchema.parse(input);
  const ids = [...new Set(input.ids)];
  const reviews = await prisma.review.findMany({ where: { id: { in: ids } }, include: { generation: { select: { slug: true, fullName: true } } } });
  // Skip no-ops (approving an approved review would re-notify its author).
  const targets = reviews.filter((r) => (action === "approve" ? r.status !== "APPROVED" : action === "reject" ? r.status !== "REJECTED" : r.reportCount > 0));
  const data = reviewData(action, note);
  const updated = await prisma.$transaction(async (tx) => {
    if (action === "resolve_reports") await tx.reviewReport.updateMany({ where: { reviewId: { in: targets.map((r) => r.id) }, resolved: false }, data: { resolved: true } });
    const out = [];
    for (const r of targets) out.push(await tx.review.update({ where: { id: r.id }, data }));
    return out;
  });
  for (const g of new Set(targets.map((r) => r.generationId))) await recomputeReviewStats(g);
  for (const [i, r] of targets.entries()) await afterReviewChange(actor.id, r, updated[i], action, note);
  return { updated: targets.length, skipped: ids.length - targets.length, notFound: ids.length - reviews.length };
}

/** Many comments at once, reusing the single-comment rules. */
export async function bulkModerateComments(actor: Actor, input: z.infer<typeof bulkCommentSchema>) {
  assertModerator(actor);
  const { action } = bulkCommentSchema.parse(input);
  const ids = [...new Set(input.ids)];
  const found = await prisma.reviewComment.findMany({ where: { id: { in: ids } }, select: { id: true, status: true, deletedAt: true } });
  const targets = found.filter((c) => !c.deletedAt && (action === "hide" ? c.status !== "HIDDEN" : action === "unhide" ? c.status === "HIDDEN" : true));
  for (const c of targets) {
    const r = await moderateComment(c.id, action);
    await audit(actor.id, `comment.${action}`, "review_comment", c.id, r.before, r.after);
  }
  return { updated: targets.length, skipped: ids.length - targets.length, notFound: ids.length - found.length };
}

export type ModerationCounts = { pendingReviews: number; reportedReviews: number; flaggedComments: number; total: number };

/** One cheap aggregate for the admin nav badges and tab chips. Matches the admin queues' filters. */
export async function moderationCounts(): Promise<ModerationCounts> {
  const [row] = await prisma.$queryRaw<{ p: bigint; r: bigint; c: bigint }[]>`
    SELECT
      (SELECT count(*) FROM reviews WHERE status = 'PENDING' AND "deletedAt" IS NULL) AS p,
      (SELECT count(*) FROM reviews WHERE "reportCount" > 0 AND "deletedAt" IS NULL) AS r,
      (SELECT count(*) FROM review_comments WHERE "deletedAt" IS NULL AND ("reportCount" > 0 OR status = 'HIDDEN')) AS c`;
  const pendingReviews = Number(row.p), reportedReviews = Number(row.r), flaggedComments = Number(row.c);
  return { pendingReviews, reportedReviews, flaggedComments, total: pendingReviews + reportedReviews + flaggedComments };
}
