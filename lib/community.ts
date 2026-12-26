/**
 * Runner community features: review photos & videos, likes and comments.
 * All of it is user-generated and real — nothing here seeds or invents content or counts.
 * Route handlers stay thin; the rules live here so they can be tested directly.
 */
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { ApiError } from "./api";
import { audit } from "./audit";
import { prisma } from "./db";
import { notifyAdmins, notifyUser } from "./notify";
import { isOwnUploadUrl, sniffImage, storeBuffer } from "./storage";
import { youtubeId } from "./youtube";

export const MAX_PHOTOS = 6;
export const MAX_VIDEOS = 2;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const COMMENT_MIN = 2;
export const COMMENT_MAX = 1000;
export const COMMENT_AUTO_HIDE_REPORTS = 3;

type Actor = { id: string; emailVerified: boolean };

function requireVerified(u: Actor, what: string) {
  if (!u.emailVerified) throw new ApiError(403, "email_unverified", `Please verify your email before ${what}`);
}

/* ─────────────── Photos ─────────────── */

/**
 * Validate and store a runner's photo. Re-encodes to WebP (max 1600px) with sharp, which drops EXIF/GPS metadata
 * so a phone photo never leaks where it was taken. SVG and anything that isn't a real JPEG/PNG/WebP/AVIF is refused.
 */
export async function processReviewPhoto(buf: Buffer): Promise<{ url: string; width: number | null; height: number | null }> {
  if (!buf.length) throw new ApiError(422, "empty_file", "The file is empty");
  if (buf.length > MAX_PHOTO_BYTES) throw new ApiError(413, "too_large", "Photos must be 5 MB or smaller");
  if (!sniffImage(buf)) throw new ApiError(415, "unsupported_type", "Only JPEG, PNG, WebP or AVIF photos are allowed");
  let sharp: (typeof import("sharp"))["default"] | null = null;
  try { sharp = (await import("sharp")).default; } catch { sharp = null; }
  if (!sharp) throw new ApiError(503, "image_processing_unavailable", "Photo processing isn't available on this server");
  let out: { data: Buffer; info: { width: number; height: number } };
  try {
    out = await sharp(buf, { failOn: "error", limitInputPixels: 50_000_000 })
      .rotate() // honour the phone's orientation before metadata is dropped
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new ApiError(422, "invalid_image", "That image couldn't be read");
  }
  const stored = await storeBuffer(out.data, "webp", "image/webp");
  return { url: stored.url, width: out.info.width, height: out.info.height };
}

/* ─────────────── Review media ─────────────── */

export type PhotoInput = { url: string; width?: number | null; height?: number | null; caption?: string | null };

/** Turn submitted photos/video links into ReviewMedia rows, enforcing limits and provenance. */
export function buildReviewMedia(photos: PhotoInput[] = [], videos: string[] = []): Prisma.ReviewMediaCreateWithoutReviewInput[] {
  if (photos.length > MAX_PHOTOS) throw new ApiError(422, "too_many_photos", `Up to ${MAX_PHOTOS} photos per review`);
  if (videos.length > MAX_VIDEOS) throw new ApiError(422, "too_many_videos", `Up to ${MAX_VIDEOS} videos per review`);
  const rows: Prisma.ReviewMediaCreateWithoutReviewInput[] = [];
  const seen = new Set<string>();
  photos.forEach((p) => {
    if (!isOwnUploadUrl(p.url)) throw new ApiError(422, "invalid_photo", "Photos must be uploaded through I’m a Runner");
    if (seen.has(p.url)) return;
    seen.add(p.url);
    rows.push({ kind: "PHOTO", url: p.url, width: p.width ?? null, height: p.height ?? null, caption: p.caption?.trim().slice(0, 140) || null, position: rows.length });
  });
  videos.forEach((v) => {
    const id = youtubeId(v.trim());
    if (!id) throw new ApiError(422, "invalid_video", "Videos must be a YouTube or YouTube Shorts link");
    if (seen.has(id)) return;
    seen.add(id);
    rows.push({ kind: "VIDEO", youtubeId: id, position: rows.length });
  });
  return rows;
}

export type MediaView = { id: string; kind: "PHOTO" | "VIDEO"; url: string | null; youtubeId: string | null; caption: string | null; width: number | null; height: number | null };
export const mediaView = (m: { id: string; kind: "PHOTO" | "VIDEO"; url: string | null; youtubeId: string | null; caption: string | null; width: number | null; height: number | null }): MediaView =>
  ({ id: m.id, kind: m.kind, url: m.url, youtubeId: m.youtubeId, caption: m.caption, width: m.width, height: m.height });

/* ─────────────── Likes ─────────────── */

/** Like or unlike a published review ("Helpful"). Counts stay consistent with the vote table. */
export async function toggleReviewLike(reviewId: string, userId: string, want?: boolean) {
  const r = await prisma.review.findUnique({ where: { id: reviewId }, select: { userId: true, status: true, deletedAt: true } });
  if (!r || r.status !== "APPROVED" || r.deletedAt) throw new ApiError(404, "not_found", "Review not found");
  if (r.userId === userId) throw new ApiError(422, "own_review", "You can't like your own review");
  return prisma.$transaction(async (tx) => {
    const has = await tx.reviewVote.findUnique({ where: { reviewId_userId: { reviewId, userId } } });
    const like = want ?? !has;
    if (like && !has) await tx.reviewVote.create({ data: { reviewId, userId } });
    if (!like && has) await tx.reviewVote.delete({ where: { reviewId_userId: { reviewId, userId } } });
    const helpfulCount = await tx.reviewVote.count({ where: { reviewId } });
    await tx.review.update({ where: { id: reviewId }, data: { helpfulCount } });
    return { liked: like, helpfulCount };
  });
}

export async function toggleCommentLike(commentId: string, userId: string, want?: boolean) {
  const c = await prisma.reviewComment.findUnique({ where: { id: commentId }, select: { userId: true, status: true, deletedAt: true } });
  if (!c || c.status !== "VISIBLE" || c.deletedAt) throw new ApiError(404, "not_found", "Comment not found");
  if (c.userId === userId) throw new ApiError(422, "own_comment", "You can't like your own comment");
  return prisma.$transaction(async (tx) => {
    const has = await tx.reviewCommentLike.findUnique({ where: { commentId_userId: { commentId, userId } } });
    const like = want ?? !has;
    if (like && !has) await tx.reviewCommentLike.create({ data: { commentId, userId } });
    if (!like && has) await tx.reviewCommentLike.delete({ where: { commentId_userId: { commentId, userId } } });
    const likeCount = await tx.reviewCommentLike.count({ where: { commentId } });
    await tx.reviewComment.update({ where: { id: commentId }, data: { likeCount } });
    return { liked: like, likeCount };
  });
}

/** Which of these reviews the viewer has liked — fetched client-side so shoe pages stay cacheable. */
export async function likedReviews(userId: string, reviewIds: string[]) {
  if (!reviewIds.length) return [];
  const v = await prisma.reviewVote.findMany({ where: { userId, reviewId: { in: reviewIds.slice(0, 200) } }, select: { reviewId: true } });
  return v.map((x) => x.reviewId);
}

/* ─────────────── Comments ─────────────── */

export const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]{2,}\.(com|in|net|org|io|co|xyz|ly|me|info|biz|shop|store|link|site|app|club|online)\b|@[a-z0-9_.-]+\.[a-z]{2,})/i;

/** Normalise a comment body and reject links (the main spam vector) and empty/oversized text. */
export function cleanCommentBody(raw: string): string {
  const body = raw.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (body.length < COMMENT_MIN) throw new ApiError(422, "too_short", "Write at least 2 characters");
  if (body.length > COMMENT_MAX) throw new ApiError(422, "too_long", `Comments can be up to ${COMMENT_MAX} characters`);
  if (LINK.test(body)) throw new ApiError(422, "links_not_allowed", "Links aren't allowed in comments");
  return body;
}

const authorName = (u: { name: string | null; profile?: { displayName: string | null } | null }) => u.profile?.displayName || u.name?.split(" ")[0] || "Runner";

export type CommentView = {
  id: string; parentId: string | null; body: string; author: string; createdAt: string; likeCount: number;
  mine: boolean; liked: boolean; isReviewAuthor: boolean; replies: CommentView[];
};

/** Visible comments for a published review, threaded one level deep. */
export async function listComments(reviewId: string, viewerId?: string | null): Promise<CommentView[]> {
  const review = await prisma.review.findUnique({ where: { id: reviewId }, select: { userId: true, status: true, deletedAt: true } });
  if (!review || review.status !== "APPROVED" || review.deletedAt) throw new ApiError(404, "not_found", "Review not found");
  const rows = await prisma.reviewComment.findMany({
    where: { reviewId, status: "VISIBLE", deletedAt: null },
    include: { user: { select: { name: true, profile: { select: { displayName: true } } } }, ...(viewerId ? { likes: { where: { userId: viewerId }, select: { userId: true } } } : {}) },
    orderBy: { createdAt: "asc" },
    take: 300,
  });
  const views = new Map<string, CommentView>();
  for (const c of rows) {
    views.set(c.id, {
      id: c.id, parentId: c.parentId, body: c.body, author: authorName(c.user), createdAt: c.createdAt.toISOString(), likeCount: c.likeCount,
      mine: !!viewerId && c.userId === viewerId, liked: !!viewerId && ((c as unknown as { likes?: unknown[] }).likes?.length ?? 0) > 0,
      isReviewAuthor: c.userId === review.userId, replies: [],
    });
  }
  const top: CommentView[] = [];
  for (const v of views.values()) {
    if (v.parentId && views.has(v.parentId)) views.get(v.parentId)!.replies.push(v);
    else if (!v.parentId) top.push(v);
  }
  return top;
}

async function syncCommentCount(reviewId: string) {
  const n = await prisma.reviewComment.count({ where: { reviewId, status: "VISIBLE", deletedAt: null } });
  await prisma.review.update({ where: { id: reviewId }, data: { commentCount: n } });
  return n;
}

/** Post a comment or a reply (one level). Published straight away; reports and moderators can hide it. */
export async function addComment(reviewId: string, user: Actor, input: { body: string; parentId?: string | null }) {
  requireVerified(user, "commenting");
  const body = cleanCommentBody(input.body);
  const review = await prisma.review.findUnique({ where: { id: reviewId }, include: { generation: { select: { fullName: true, slug: true } } } });
  if (!review || review.status !== "APPROVED" || review.deletedAt) throw new ApiError(404, "not_found", "Review not found");
  let parentId: string | null = null;
  let parentAuthor: string | null = null;
  if (input.parentId) {
    const p = await prisma.reviewComment.findUnique({ where: { id: input.parentId } });
    if (!p || p.reviewId !== reviewId || p.status !== "VISIBLE" || p.deletedAt) throw new ApiError(404, "not_found", "The comment you're replying to is gone");
    parentId = p.parentId ?? p.id; // keep threads one level deep
    parentAuthor = p.userId;
  }
  const c = await prisma.reviewComment.create({ data: { reviewId, userId: user.id, parentId, body } });
  await syncCommentCount(reviewId);
  const link = `/shoe/${review.generation.slug}#review-${review.id}`;
  if (review.userId !== user.id) {
    await notifyUser(review.userId, "review.comment", "New comment on your review", `Someone commented on your review of the ${review.generation.fullName}.`, { link, dedupeKey: `comment:${c.id}` }).catch(() => null);
  }
  if (parentAuthor && parentAuthor !== user.id && parentAuthor !== review.userId) {
    await notifyUser(parentAuthor, "review.reply", "New reply to your comment", `Someone replied to your comment on a ${review.generation.fullName} review.`, { link, dedupeKey: `reply:${c.id}` }).catch(() => null);
  }
  return c;
}

/** Soft-delete your own comment (replies to it disappear with it). */
export async function deleteOwnComment(commentId: string, userId: string) {
  const c = await prisma.reviewComment.findUnique({ where: { id: commentId } });
  if (!c || c.deletedAt) throw new ApiError(404, "not_found", "Comment not found");
  if (c.userId !== userId) throw new ApiError(403, "forbidden", "You can only delete your own comments");
  const now = new Date();
  await prisma.reviewComment.updateMany({ where: { OR: [{ id: commentId }, { parentId: commentId }] }, data: { deletedAt: now } });
  await syncCommentCount(c.reviewId);
  return { deleted: true };
}

/** Report a comment. Three independent reports hide it until a moderator reviews it. */
export async function reportComment(commentId: string, userId: string, reason: string) {
  const c = await prisma.reviewComment.findUnique({ where: { id: commentId } });
  if (!c || c.deletedAt) throw new ApiError(404, "not_found", "Comment not found");
  if (c.userId === userId) throw new ApiError(422, "own_comment", "You can't report your own comment");
  const r = reason.trim().slice(0, 600);
  if (r.length < 3) throw new ApiError(422, "reason_required", "Tell us briefly what's wrong");
  try {
    await prisma.reviewCommentReport.create({ data: { commentId, userId, reason: r } });
  } catch (e) {
    if (String((e as Error).message).includes("Unique constraint")) return { reported: true, hidden: c.status === "HIDDEN" };
    throw e;
  }
  const reportCount = await prisma.reviewCommentReport.count({ where: { commentId, resolved: false } });
  const hide = reportCount >= COMMENT_AUTO_HIDE_REPORTS && c.status === "VISIBLE";
  await prisma.reviewComment.update({ where: { id: commentId }, data: { reportCount, ...(hide ? { status: "HIDDEN" } : {}) } });
  if (hide) await syncCommentCount(c.reviewId);
  await notifyAdmins("admin.review_reported", hide ? "Comment auto-hidden after reports" : "Comment reported", `${r}\n\n“${c.body.slice(0, 200)}”`, { link: "/admin/reviews?tab=comments", email: hide, dedupeKey: `comment:${commentId}:${reportCount}` });
  return { reported: true, hidden: hide || c.status === "HIDDEN" };
}

/** Moderator actions on a comment. */
export async function moderateComment(commentId: string, action: "hide" | "unhide" | "delete" | "resolve_reports") {
  const c = await prisma.reviewComment.findUnique({ where: { id: commentId } });
  if (!c) throw new ApiError(404, "not_found", "Comment not found");
  if (action === "resolve_reports" || action === "unhide") await prisma.reviewCommentReport.updateMany({ where: { commentId }, data: { resolved: true } });
  const data: Prisma.ReviewCommentUpdateInput =
    action === "hide" ? { status: "HIDDEN" } :
    action === "unhide" ? { status: "VISIBLE", reportCount: 0 } :
    action === "delete" ? { deletedAt: new Date() } : { reportCount: 0 };
  const after = await prisma.reviewComment.update({ where: { id: commentId }, data });
  await syncCommentCount(c.reviewId);
  return { before: { status: c.status, deletedAt: c.deletedAt, reportCount: c.reportCount }, after: { status: after.status, deletedAt: after.deletedAt, reportCount: after.reportCount } };
}

/* ─────────────── Review input (shared by create and edit) ─────────────── */

export const REVIEW_ASPECTS = ["comfort", "fit", "cushioning", "grip", "durability", "breathability", "performance"] as const;

export const reviewInputSchema = z.object({
  overall: z.number().int().min(1).max(5),
  ratings: z.record(z.enum(REVIEW_ASPECTS), z.number().int().min(1).max(5)).optional(),
  title: z.string().trim().min(4).max(120),
  body: z.string().trim().min(40, "Please write at least 40 characters").max(5000),
  runningExperience: z.string().max(40).nullable().optional(),
  weeklyKm: z.number().int().min(0).max(400).nullable().optional(),
  dateOfUse: z.string().date().nullable().optional(),
  kmUsed: z.number().int().min(0).max(5000).nullable().optional(),
  sizing: z.enum(["small", "true", "large"]).nullable().optional(),
  photos: z.array(z.object({ url: z.string().max(500), width: z.number().int().positive().max(10000).nullable().optional(), height: z.number().int().positive().max(10000).nullable().optional(), caption: z.string().max(140).nullable().optional() })).max(MAX_PHOTOS).optional(),
  videos: z.array(z.string().max(300)).max(MAX_VIDEOS).optional(),
});
export type ReviewInput = z.infer<typeof reviewInputSchema>;

/* ─────────────── Live stats (counts can't wait for the ISR cache) ─────────────── */

export type ReviewStat = { id: string; helpfulCount: number; commentCount: number; liked: boolean; mine: boolean };

/**
 * Current counts for published reviews, plus whether the viewer liked / wrote each one.
 * `mine` is a boolean computed here, so user ids never appear in cached page HTML or in this response.
 */
export async function reviewStats(reviewIds: string[], viewerId?: string | null): Promise<ReviewStat[]> {
  const ids = [...new Set(reviewIds)].slice(0, 100);
  if (!ids.length) return [];
  const rows = await prisma.review.findMany({ where: { id: { in: ids }, status: "APPROVED", deletedAt: null }, select: { id: true, userId: true, helpfulCount: true, commentCount: true } });
  const liked = viewerId ? new Set(await likedReviews(viewerId, rows.map((r) => r.id))) : new Set<string>();
  return rows.map((r) => ({ id: r.id, helpfulCount: r.helpfulCount, commentCount: r.commentCount, liked: liked.has(r.id), mine: !!viewerId && r.userId === viewerId }));
}

/* ─────────────── Edit / delete your own review ─────────────── */

/** Full editable view of your own review (any status), for the edit form. */
export async function ownReview(reviewId: string, userId: string) {
  const r = await prisma.review.findUnique({ where: { id: reviewId }, include: { ratings: true, media: { orderBy: { position: "asc" } }, generation: { select: { fullName: true, slug: true } } } });
  if (!r || r.deletedAt) throw new ApiError(404, "not_found", "Review not found");
  if (r.userId !== userId) throw new ApiError(403, "forbidden", "You can only edit your own reviews");
  return {
    id: r.id, status: r.status, overall: r.overall, title: r.title, body: r.body, runningExperience: r.runningExperience, weeklyKm: r.weeklyKm,
    dateOfUse: r.dateOfUse ? r.dateOfUse.toISOString().slice(0, 10) : null, kmUsed: r.kmUsed, sizing: r.sizing,
    ratings: Object.fromEntries(r.ratings.map((x) => [x.aspect, x.score])), media: r.media.map(mediaView), shoe: r.generation,
  };
}

/**
 * Edit your own review. Any change sends it back to moderation (PENDING), so it leaves public pages until a
 * moderator approves it again. Likes and comments are kept; removed photos/videos are deleted.
 */
export async function updateOwnReview(reviewId: string, user: Actor, input: ReviewInput) {
  requireVerified(user, "editing reviews");
  const before = await prisma.review.findUnique({ where: { id: reviewId }, include: { ratings: true, media: true, generation: { select: { fullName: true } } } });
  if (!before || before.deletedAt) throw new ApiError(404, "not_found", "Review not found");
  if (before.userId !== user.id) throw new ApiError(403, "forbidden", "You can only edit your own reviews");
  const media = buildReviewMedia(input.photos, input.videos);
  await prisma.$transaction([
    prisma.reviewRating.deleteMany({ where: { reviewId } }),
    prisma.reviewMedia.deleteMany({ where: { reviewId } }),
    prisma.review.update({
      where: { id: reviewId },
      data: {
        overall: input.overall, title: input.title, body: input.body, runningExperience: input.runningExperience ?? null, weeklyKm: input.weeklyKm ?? null,
        dateOfUse: input.dateOfUse ? new Date(input.dateOfUse) : null, kmUsed: input.kmUsed ?? null, sizing: input.sizing ?? null,
        status: "PENDING", moderationNote: null,
        ratings: { create: Object.entries(input.ratings ?? {}).map(([aspect, score]) => ({ aspect, score: score as number })) },
        media: { create: media },
      },
    }),
  ]);
  await audit(user.id, "review.edit", "Review", reviewId,
    { status: before.status, title: before.title, overall: before.overall, media: before.media.length },
    { status: "PENDING", title: input.title, overall: input.overall, media: media.length });
  await notifyAdmins("admin.review_reported", `Edited review awaiting moderation: ${before.generation.fullName}`, input.title, { link: "/admin/reviews", email: false, dedupeKey: `edit:${reviewId}:${Date.now()}` });
  return { id: reviewId, status: "PENDING" as const };
}

/** Soft-delete your own review. It disappears everywhere; the shoe can be reviewed again later. */
export async function deleteOwnReview(reviewId: string, userId: string) {
  const r = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!r || r.deletedAt) throw new ApiError(404, "not_found", "Review not found");
  if (r.userId !== userId) throw new ApiError(403, "forbidden", "You can only delete your own reviews");
  await prisma.review.update({ where: { id: reviewId }, data: { deletedAt: new Date() } });
  await audit(userId, "review.delete_own", "Review", reviewId, { status: r.status, title: r.title }, { deleted: true });
  return { deleted: true };
}

/* ─────────────── Reports ─────────────── */

export const REPORT_REASONS = {
  spam: "Spam or advertising",
  offensive: "Offensive or abusive",
  fake: "Fake or misleading",
  off_topic: "Not about this shoe",
  personal_info: "Personal information",
  other: "Other",
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;

/** Accepts the new {reason: enum, details} shape and the older free-text {reason}. Returns one stored string. */
export const reportInputSchema = z.object({ reason: z.string().trim().min(1).max(500), details: z.string().trim().max(500).optional().nullable() });
export function formatReport(input: { reason: string; details?: string | null }): string {
  const key = input.reason as ReportReason;
  const details = input.details?.trim();
  if (key in REPORT_REASONS) {
    if (key === "other" && !details) throw new ApiError(422, "details_required", "Please tell us briefly what's wrong");
    return details ? `${REPORT_REASONS[key]}: ${details}` : REPORT_REASONS[key];
  }
  const free = [input.reason.trim(), details].filter(Boolean).join(": ");
  if (free.length < 3) throw new ApiError(422, "reason_required", "Tell us briefly what's wrong");
  return free.slice(0, 500);
}
