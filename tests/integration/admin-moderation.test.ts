import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { BULK_MAX, bulkModerateComments, bulkModerateReviews, moderateReview, moderationCounts } from "@/app/api/admin/reviews/moderation";

const MOD = ["admin.access", "reviews.moderate"];
let admin: { id: string; permissions: string[] };
let runner: { id: string; permissions: string[] };
const authors: string[] = [];
let gens: { id: string }[] = [];

async function user(tag: string) {
  const roleId = (await prisma.role.findUniqueOrThrow({ where: { key: "user" } })).id;
  return prisma.user.create({ data: { email: `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@moderation.test`, name: `${tag} Runner`, roleId, emailVerifiedAt: new Date() } });
}
async function review(i: number, data: Partial<{ status: "PENDING" | "APPROVED" | "REJECTED"; reportCount: number }> = {}) {
  return prisma.review.create({ data: { userId: authors[i], generationId: gens[i].id, overall: 4, title: `Moderation test ${i}`, body: "z".repeat(60), status: data.status ?? "PENDING", reportCount: data.reportCount ?? 0 } });
}
const auditCount = (action: string, ids: string[]) => prisma.auditLog.count({ where: { actorId: admin.id, action, entityId: { in: ids } } });

beforeAll(async () => {
  const a = await user("admin");
  admin = { id: a.id, permissions: MOD };
  runner = { id: (await user("runner")).id, permissions: [] };
  for (let i = 0; i < 6; i++) authors.push((await user(`author${i}`)).id);
  gens = await prisma.shoeGeneration.findMany({ where: { publishStatus: "PUBLISHED", deletedAt: null }, select: { id: true }, take: 6, orderBy: { createdAt: "asc" } });
});

afterAll(async () => {
  const ids = (await prisma.user.findMany({ where: { email: { endsWith: "@moderation.test" } }, select: { id: true } })).map((u) => u.id);
  const genIds = gens.map((g) => g.id);
  await prisma.auditLog.deleteMany({ where: { actorId: { in: ids } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
  // Restore the cached rating stats on the shoes we touched.
  const { recomputeReviewStats } = await import("@/lib/ingestion/catalogue");
  for (const g of genIds) await recomputeReviewStats(g);
  await prisma.$disconnect();
});

describe("bulk review moderation", () => {
  it("requires the reviews.moderate permission", async () => {
    const r = await review(0);
    await expect(bulkModerateReviews(runner, { ids: [r.id], action: "approve" })).rejects.toMatchObject({ status: 403 });
    await expect(bulkModerateReviews({ id: runner.id, permissions: ["reviews.moderate"] }, { ids: [r.id], action: "approve" })).rejects.toBeInstanceOf(ApiError);
    expect((await prisma.review.findUniqueOrThrow({ where: { id: r.id } })).status).toBe("PENDING");
    await prisma.review.delete({ where: { id: r.id } });
  });

  it(`refuses more than ${BULK_MAX} ids`, async () => {
    const ids = Array.from({ length: BULK_MAX + 1 }, (_, i) => `id${i}`);
    await expect(bulkModerateReviews(admin, { ids, action: "approve" })).rejects.toThrow();
  });

  it("approves many, notifies each author once and writes one audit row each", async () => {
    const rs = await Promise.all([review(0), review(1), review(2)]);
    const ids = rs.map((r) => r.id);
    const res = await bulkModerateReviews(admin, { ids: [...ids, "missing-id"], action: "approve" });
    expect(res).toEqual({ updated: 3, skipped: 1, notFound: 1 });
    expect((await prisma.review.findMany({ where: { id: { in: ids } } })).every((r) => r.status === "APPROVED")).toBe(true);
    expect(await auditCount("review.approve", ids)).toBe(3);
    expect(await prisma.notification.count({ where: { userId: { in: authors.slice(0, 3) }, title: "Your review is live" } })).toBe(3);
    // Stats recomputed for the shoe.
    expect((await prisma.shoeGeneration.findUniqueOrThrow({ where: { id: gens[0].id } })).reviewCount).toBeGreaterThan(0);
    // Running it again is a no-op: no duplicate notifications or audit rows.
    expect(await bulkModerateReviews(admin, { ids, action: "approve" })).toMatchObject({ updated: 0, skipped: 3 });
    expect(await auditCount("review.approve", ids)).toBe(3);
    await prisma.review.deleteMany({ where: { id: { in: ids } } });
  });

  it("rejects many with a shared note", async () => {
    const rs = await Promise.all([review(3), review(4)]);
    const ids = rs.map((r) => r.id);
    expect(await bulkModerateReviews(admin, { ids, action: "reject", note: "Not about this shoe" })).toMatchObject({ updated: 2 });
    const after = await prisma.review.findMany({ where: { id: { in: ids } } });
    expect(after.every((r) => r.status === "REJECTED" && r.moderationNote === "Not about this shoe")).toBe(true);
    expect(await auditCount("review.reject", ids)).toBe(2);
    await prisma.review.deleteMany({ where: { id: { in: ids } } });
  });

  it("dismisses reports in bulk", async () => {
    const r = await review(5, { status: "APPROVED", reportCount: 2 });
    await prisma.reviewReport.createMany({ data: [{ reviewId: r.id, userId: authors[0], reason: "spam" }, { reviewId: r.id, userId: authors[1], reason: "fake" }] });
    expect(await bulkModerateReviews(admin, { ids: [r.id], action: "resolve_reports" })).toMatchObject({ updated: 1 });
    expect((await prisma.review.findUniqueOrThrow({ where: { id: r.id } })).reportCount).toBe(0);
    expect(await prisma.reviewReport.count({ where: { reviewId: r.id, resolved: false } })).toBe(0);
    await prisma.review.delete({ where: { id: r.id } });
  });

  it("single-review moderation still works through the shared function", async () => {
    const r = await review(0);
    expect((await moderateReview(admin.id, r.id, "verify_purchase")).verifiedPurchase).toBe(true);
    expect((await moderateReview(admin.id, r.id, "approve")).status).toBe("APPROVED");
    expect(await auditCount("review.verify_purchase", [r.id])).toBe(1);
    await expect(moderateReview(admin.id, "missing-id", "approve")).rejects.toMatchObject({ status: 404 });
    await prisma.review.delete({ where: { id: r.id } });
  });
});

describe("bulk comment moderation", () => {
  it("hides, restores and deletes selected comments", async () => {
    const r = await review(1, { status: "APPROVED" });
    const cs = await Promise.all([0, 2, 3].map((i) => prisma.reviewComment.create({ data: { reviewId: r.id, userId: authors[i], body: `Comment ${i}` } })));
    const ids = cs.map((c) => c.id);
    await expect(bulkModerateComments(runner, { ids, action: "hide" })).rejects.toMatchObject({ status: 403 });

    expect(await bulkModerateComments(admin, { ids, action: "hide" })).toMatchObject({ updated: 3 });
    expect((await prisma.reviewComment.findMany({ where: { id: { in: ids } } })).every((c) => c.status === "HIDDEN")).toBe(true);
    expect(await auditCount("comment.hide", ids)).toBe(3);

    expect(await bulkModerateComments(admin, { ids: ids.slice(0, 2), action: "unhide" })).toMatchObject({ updated: 2 });
    expect((await prisma.reviewComment.findUniqueOrThrow({ where: { id: ids[0] } })).status).toBe("VISIBLE");

    expect(await bulkModerateComments(admin, { ids, action: "delete" })).toMatchObject({ updated: 3 });
    expect((await prisma.reviewComment.findMany({ where: { id: { in: ids } } })).every((c) => c.deletedAt)).toBe(true);
    expect((await prisma.review.findUniqueOrThrow({ where: { id: r.id } })).commentCount).toBe(0);
    // Already deleted: skipped, nothing re-audited.
    expect(await bulkModerateComments(admin, { ids, action: "delete" })).toMatchObject({ updated: 0, skipped: 3 });
    await expect(bulkModerateComments(admin, { ids: Array.from({ length: BULK_MAX + 1 }, (_, i) => `c${i}`), action: "hide" })).rejects.toThrow();
    await prisma.review.delete({ where: { id: r.id } });
  });
});

describe("moderation counts", () => {
  it("counts pending and reported reviews and flagged comments, ignoring deleted ones", async () => {
    const before = await moderationCounts();
    const pending = await review(2);
    const deletedPending = await prisma.review.update({ where: { id: (await review(3)).id }, data: { deletedAt: new Date() } });
    const reported = await review(4, { status: "APPROVED", reportCount: 1 });
    const hidden = await prisma.reviewComment.create({ data: { reviewId: reported.id, userId: authors[0], body: "hidden one", status: "HIDDEN" } });
    await prisma.reviewComment.create({ data: { reviewId: reported.id, userId: authors[1], body: "fine one" } });
    const after = await moderationCounts();
    expect(after.pendingReviews - before.pendingReviews).toBe(1);
    expect(after.reportedReviews - before.reportedReviews).toBe(1);
    expect(after.flaggedComments - before.flaggedComments).toBe(1);
    expect(after.total).toBe(after.pendingReviews + after.reportedReviews + after.flaggedComments);
    await prisma.reviewComment.delete({ where: { id: hidden.id } });
    await prisma.review.deleteMany({ where: { id: { in: [pending.id, deletedPending.id, reported.id] } } });
  });
});
