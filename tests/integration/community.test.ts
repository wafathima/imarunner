import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { rm } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/db";
import {
  addComment, buildReviewMedia, cleanCommentBody, deleteOwnComment, deleteOwnReview, formatReport, likedReviews, listComments, moderateComment,
  ownReview, processReviewPhoto, reportComment, reportInputSchema, reviewInputSchema, reviewStats, toggleCommentLike, toggleReviewLike, updateOwnReview,
} from "@/lib/community";
import { isOwnUploadUrl } from "@/lib/storage";

const made: string[] = [];
let author: { id: string; emailVerified: boolean };
let fan: { id: string; emailVerified: boolean };
let other: { id: string; emailVerified: boolean };
let third: { id: string; emailVerified: boolean };
let unverified: { id: string; emailVerified: boolean };
let reviewId: string;
let pendingReviewId: string;

async function user(tag: string, verified = true) {
  const roleId = (await prisma.role.findUniqueOrThrow({ where: { key: "user" } })).id;
  const u = await prisma.user.create({ data: { email: `${tag}-${Date.now()}@community.test`, name: `${tag} Runner`, roleId, emailVerifiedAt: verified ? new Date() : null } });
  return { id: u.id, emailVerified: verified };
}

// A real 2×2 PNG, and a JPEG with an EXIF block, generated with sharp so the test needs no fixtures.
async function png(w = 40, h = 30) {
  const sharp = (await import("sharp")).default;
  return sharp({ create: { width: w, height: h, channels: 3, background: { r: 2, g: 132, b: 199 } } }).png().toBuffer();
}

beforeAll(async () => {
  [author, fan, other, third, unverified] = await Promise.all([user("author"), user("fan"), user("other"), user("third"), user("unverified", false)]);
  const gen = await prisma.shoeGeneration.findFirstOrThrow({ where: { publishStatus: "PUBLISHED", deletedAt: null } });
  const gen2 = await prisma.shoeGeneration.findFirstOrThrow({ where: { publishStatus: "PUBLISHED", deletedAt: null, id: { not: gen.id } } });
  reviewId = (await prisma.review.create({ data: { userId: author.id, generationId: gen.id, overall: 4, title: "Great daily trainer", body: "x".repeat(60), status: "APPROVED" } })).id;
  pendingReviewId = (await prisma.review.create({ data: { userId: author.id, generationId: gen2.id, overall: 3, title: "Pending one", body: "y".repeat(60), status: "PENDING" } })).id;
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: "@community.test" } } });
  for (const u of made) if (u.startsWith("/uploads/")) await rm(path.join(process.cwd(), "public", u), { force: true });
  await prisma.$disconnect();
});

describe("review photo upload", () => {
  it("re-encodes a real image to WebP and strips metadata", async () => {
    const sharp = (await import("sharp")).default;
    const jpeg = await sharp(await png(2400, 1200)).jpeg().withMetadata({ exif: { IFD0: { Make: "TestPhone", Model: "GPS-Leak" } } }).toBuffer();
    expect((await sharp(jpeg).metadata()).exif).toBeTruthy();
    const r = await processReviewPhoto(jpeg);
    made.push(r.url);
    expect(r.url).toMatch(/^\/uploads\/\d{4}-\d{2}\/[A-Za-z0-9_-]+\.webp$/);
    expect(isOwnUploadUrl(r.url)).toBe(true);
    expect(r.width).toBe(1600); // resized to max 1600px
    const { readFile } = await import("fs/promises");
    const meta = await sharp(await readFile(path.join(process.cwd(), "public", r.url))).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
  });
  it("rejects non-images, SVG, empty and oversized files", async () => {
    await expect(processReviewPhoto(Buffer.from("hello, not an image"))).rejects.toMatchObject({ code: "unsupported_type" });
    await expect(processReviewPhoto(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'))).rejects.toMatchObject({ code: "unsupported_type" });
    await expect(processReviewPhoto(Buffer.alloc(0))).rejects.toMatchObject({ code: "empty_file" });
    const big = Buffer.concat([await png(), Buffer.alloc(5 * 1024 * 1024)]);
    await expect(processReviewPhoto(big)).rejects.toMatchObject({ code: "too_large" });
  });
});

describe("review media", () => {
  it("accepts our uploads and YouTube links, refuses foreign photos and other video hosts", () => {
    const rows = buildReviewMedia([{ url: "/uploads/2026-12/abcDEF123_-x.webp", width: 800, height: 600 }], ["https://youtu.be/dQw4w9WgXcQ", "https://www.youtube.com/shorts/abcdefghijk"]);
    expect(rows.map((r) => r.kind)).toEqual(["PHOTO", "VIDEO", "VIDEO"]);
    expect(rows[1].youtubeId).toBe("dQw4w9WgXcQ");
    expect(() => buildReviewMedia([{ url: "https://evil.example.com/shoe.jpg" }])).toThrow(/uploaded through/);
    expect(() => buildReviewMedia([], ["https://vimeo.com/123"])).toThrow(/YouTube/);
    expect(() => buildReviewMedia(Array.from({ length: 7 }, (_, i) => ({ url: `/uploads/2026-12/p${i}aaaaaa.webp` })))).toThrow(/Up to 6/);
    expect(() => buildReviewMedia([], ["https://youtu.be/aaaaaaaaaaa", "https://youtu.be/bbbbbbbbbbb", "https://youtu.be/ccccccccccc"])).toThrow(/Up to 2/);
  });
  it("stores media with the review and only exposes it once approved", async () => {
    await prisma.reviewMedia.createMany({ data: buildReviewMedia([{ url: "/uploads/2026-12/pendingphoto1.webp" }]).map((m) => ({ ...m, reviewId: pendingReviewId })) as never });
    const shown = await prisma.review.findMany({ where: { id: pendingReviewId, status: "APPROVED" }, include: { media: true } });
    expect(shown).toHaveLength(0);
    expect(await prisma.reviewMedia.count({ where: { reviewId: pendingReviewId } })).toBe(1);
  });
});

describe("likes", () => {
  it("toggles a like and keeps helpfulCount in step with votes", async () => {
    expect(await toggleReviewLike(reviewId, fan.id)).toEqual({ liked: true, helpfulCount: 1 });
    expect(await toggleReviewLike(reviewId, other.id, true)).toEqual({ liked: true, helpfulCount: 2 });
    expect(await toggleReviewLike(reviewId, other.id, true)).toEqual({ liked: true, helpfulCount: 2 }); // idempotent
    expect(await likedReviews(fan.id, [reviewId, pendingReviewId])).toEqual([reviewId]);
    expect(await toggleReviewLike(reviewId, fan.id)).toEqual({ liked: false, helpfulCount: 1 });
    expect((await prisma.review.findUniqueOrThrow({ where: { id: reviewId } })).helpfulCount).toBe(1);
  });
  it("can't like your own review or an unpublished one", async () => {
    await expect(toggleReviewLike(reviewId, author.id)).rejects.toMatchObject({ code: "own_review" });
    await expect(toggleReviewLike(pendingReviewId, fan.id)).rejects.toMatchObject({ code: "not_found" });
  });
});

describe("comments", () => {
  it("rejects links, empty and oversized text", () => {
    expect(() => cleanCommentBody("check https://spam.example")).toThrow(/Links/);
    expect(() => cleanCommentBody("buy at cheapshoes.com now")).toThrow(/Links/);
    expect(() => cleanCommentBody("www.spam.in")).toThrow(/Links/);
    expect(() => cleanCommentBody(" ")).toThrow(/at least/);
    expect(() => cleanCommentBody("a".repeat(1001))).toThrow(/1000/);
    expect(cleanCommentBody("  How   was the fit after 300 km?  ")).toBe("How was the fit after 300 km?");
  });
  it("requires a verified email and a published review", async () => {
    await expect(addComment(reviewId, unverified, { body: "Nice review!" })).rejects.toMatchObject({ code: "email_unverified" });
    await expect(addComment(pendingReviewId, fan, { body: "Nice review!" })).rejects.toMatchObject({ code: "not_found" });
  });
  it("creates comments and one-level replies, notifies the reviewer, counts, likes and deletes", async () => {
    const c = await addComment(reviewId, fan, { body: "How does it fit for wide feet?" });
    const reply = await addComment(reviewId, author, { body: "Snug at first, fine after a week.", parentId: c.id });
    const nested = await addComment(reviewId, other, { body: "Same for me.", parentId: reply.id });
    expect(nested.parentId).toBe(c.id); // flattened to one level
    expect((await prisma.review.findUniqueOrThrow({ where: { id: reviewId } })).commentCount).toBe(3);
    expect(await prisma.notification.count({ where: { userId: author.id, type: "review.comment" } })).toBe(2);
    const thread = await listComments(reviewId, fan.id);
    expect(thread).toHaveLength(1);
    expect(thread[0].replies.map((r) => r.body)).toEqual(["Snug at first, fine after a week.", "Same for me."]);
    expect(thread[0].mine).toBe(true);
    expect(thread[0].replies[0].isReviewAuthor).toBe(true);

    expect(await toggleCommentLike(reply.id, fan.id)).toEqual({ liked: true, likeCount: 1 });
    expect((await listComments(reviewId, fan.id))[0].replies[0].liked).toBe(true);
    expect(await toggleCommentLike(reply.id, fan.id)).toEqual({ liked: false, likeCount: 0 });
    await expect(toggleCommentLike(c.id, fan.id)).rejects.toMatchObject({ code: "own_comment" });

    await expect(deleteOwnComment(c.id, other.id)).rejects.toMatchObject({ code: "forbidden" });
    await deleteOwnComment(nested.id, other.id);
    expect((await prisma.review.findUniqueOrThrow({ where: { id: reviewId } })).commentCount).toBe(2);
  });
  it("auto-hides a comment after three reports and lets a moderator restore it", async () => {
    const c = await addComment(reviewId, fan, { body: "This is rude off-topic text" });
    expect(await reportComment(c.id, author.id, "rude")).toEqual({ reported: true, hidden: false });
    expect(await reportComment(c.id, author.id, "rude again")).toEqual({ reported: true, hidden: false }); // one report per person
    await reportComment(c.id, other.id, "off topic");
    expect(await reportComment(c.id, third.id, "spam")).toEqual({ reported: true, hidden: true });
    expect((await listComments(reviewId)).some((x) => x.id === c.id)).toBe(false);
    await expect(reportComment(c.id, fan.id, "self")).rejects.toMatchObject({ code: "own_comment" });
    await moderateComment(c.id, "unhide");
    const after = await prisma.reviewComment.findUniqueOrThrow({ where: { id: c.id } });
    expect(after).toMatchObject({ status: "VISIBLE", reportCount: 0 });
    expect((await listComments(reviewId)).some((x) => x.id === c.id)).toBe(true);
  });
});

describe("live review stats", () => {
  it("returns current counts, liked and mine flags without exposing user ids", async () => {
    await toggleReviewLike(reviewId, third.id, true);
    const fresh = await prisma.review.findUniqueOrThrow({ where: { id: reviewId } });
    const [asThird] = await reviewStats([reviewId, pendingReviewId], third.id);
    expect(asThird).toEqual({ id: reviewId, helpfulCount: fresh.helpfulCount, commentCount: fresh.commentCount, liked: true, mine: false });
    expect(await reviewStats([reviewId, pendingReviewId], third.id)).toHaveLength(1); // unpublished reviews are left out
    const [asAuthor] = await reviewStats([reviewId], author.id);
    expect(asAuthor.mine).toBe(true);
    const [anon] = await reviewStats([reviewId]);
    expect(anon).toMatchObject({ liked: false, mine: false });
    expect(Object.keys(anon).sort()).toEqual(["commentCount", "helpfulCount", "id", "liked", "mine"]);
    expect(await reviewStats([])).toEqual([]);
    await toggleReviewLike(reviewId, third.id, false);
  });
});

describe("editing and deleting your own review", () => {
  const valid = (over: Partial<Record<string, unknown>> = {}) => reviewInputSchema.parse({
    overall: 5, ratings: { comfort: 5, fit: 4 }, title: "Even better after 200 km", body: "z".repeat(80), sizing: "true",
    photos: [{ url: "/uploads/2026-12/editphoto01.webp", width: 800, height: 600 }], videos: ["https://youtu.be/dQw4w9WgXcQ"], ...over,
  });
  let editId: string;
  beforeAll(async () => {
    const gen = await prisma.shoeGeneration.findFirstOrThrow({ where: { publishStatus: "PUBLISHED", deletedAt: null }, skip: 2 });
    const r = await prisma.review.create({ data: { userId: fan.id, generationId: gen.id, overall: 3, title: "First impressions", body: "q".repeat(60), status: "APPROVED", media: { create: buildReviewMedia([{ url: "/uploads/2026-12/oldphoto001.webp" }]) } } });
    editId = r.id;
    await toggleReviewLike(editId, other.id, true);
    await addComment(editId, other, { body: "How is the grip in rain?" });
  });

  it("only the author can view or edit, and only with a verified email", async () => {
    await expect(ownReview(editId, other.id)).rejects.toMatchObject({ code: "forbidden" });
    await expect(updateOwnReview(editId, other, valid())).rejects.toMatchObject({ code: "forbidden" });
    await expect(updateOwnReview(editId, { id: fan.id, emailVerified: false }, valid())).rejects.toMatchObject({ code: "email_unverified" });
    expect((await ownReview(editId, fan.id)).media).toHaveLength(1);
  });

  it("enforces media limits and provenance on edit", async () => {
    await expect(updateOwnReview(editId, fan, valid({ photos: [{ url: "https://evil.example.com/x.jpg" }] }))).rejects.toMatchObject({ code: "invalid_photo" });
    expect(() => valid({ photos: Array.from({ length: 7 }, (_, i) => ({ url: `/uploads/2026-12/p${i}aaaaaa.webp` })) })).toThrow();
    expect(() => valid({ body: "too short" })).toThrow();
    // a failed edit changes nothing
    expect((await prisma.review.findUniqueOrThrow({ where: { id: editId } })).status).toBe("APPROVED");
  });

  it("saves the edit, replaces media and ratings, keeps likes and comments, and resets to PENDING", async () => {
    expect(await updateOwnReview(editId, fan, valid())).toEqual({ id: editId, status: "PENDING" });
    const r = await prisma.review.findUniqueOrThrow({ where: { id: editId }, include: { media: { orderBy: { position: "asc" } }, ratings: true } });
    expect(r).toMatchObject({ status: "PENDING", title: "Even better after 200 km", overall: 5, sizing: "true", helpfulCount: 1, commentCount: 1 });
    expect(r.media.map((m) => m.url ?? m.youtubeId)).toEqual(["/uploads/2026-12/editphoto01.webp", "dQw4w9WgXcQ"]);
    expect(r.ratings.map((x) => `${x.aspect}:${x.score}`).sort()).toEqual(["comfort:5", "fit:4"]);
    expect(await reviewStats([editId], other.id)).toEqual([]); // hidden from public stats until re-approved
    expect(await prisma.auditLog.count({ where: { entityId: editId, action: "review.edit" } })).toBe(1);
  });

  it("soft-deletes only your own review", async () => {
    await expect(deleteOwnReview(editId, other.id)).rejects.toMatchObject({ code: "forbidden" });
    expect(await deleteOwnReview(editId, fan.id)).toEqual({ deleted: true });
    expect((await prisma.review.findUniqueOrThrow({ where: { id: editId } })).deletedAt).not.toBeNull();
    await expect(ownReview(editId, fan.id)).rejects.toMatchObject({ code: "not_found" });
    await expect(deleteOwnReview(editId, fan.id)).rejects.toMatchObject({ code: "not_found" });
  });
});

describe("report reasons", () => {
  it("maps reason codes to labels, requires details for Other, and still accepts free text", () => {
    expect(formatReport(reportInputSchema.parse({ reason: "spam" }))).toBe("Spam or advertising");
    expect(formatReport({ reason: "offensive", details: "  insults another runner " })).toBe("Offensive or abusive: insults another runner");
    expect(() => formatReport({ reason: "other", details: "" })).toThrow(/what's wrong/);
    expect(formatReport({ reason: "other", details: "Wrong shoe in the photos" })).toBe("Other: Wrong shoe in the photos");
    expect(formatReport({ reason: "it is rude" })).toBe("it is rude"); // older clients
    expect(() => formatReport({ reason: "x" })).toThrow();
    expect(() => reportInputSchema.parse({ reason: "spam", details: "d".repeat(501) })).toThrow();
  });
  it("stores a structured comment report", async () => {
    const c = await addComment(reviewId, fan, { body: "Selling these cheap, message me" });
    await reportComment(c.id, other.id, formatReport({ reason: "spam", details: "selling" }));
    expect((await prisma.reviewCommentReport.findFirstOrThrow({ where: { commentId: c.id } })).reason).toBe("Spam or advertising: selling");
  });
});
