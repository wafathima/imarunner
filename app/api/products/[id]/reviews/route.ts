import { ApiError, authed, handler, limit, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { notifyAdmins } from "@/lib/notify";
import { AUTHOR_SELECT, publicAuthor } from "@/lib/runner-profile";
import { byMostHelpful } from "@/lib/review-rank";
import { buildReviewMedia, mediaView, reviewInputSchema } from "@/lib/community";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/products/:id/reviews?sort=helpful|newest|highest|lowest&minRating= */
export const GET = handler(async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  const sp = new URL(req.url).searchParams;
  const sort = sp.get("sort") ?? "helpful";
  const orderBy = sort === "newest" ? { createdAt: "desc" as const } : sort === "highest" ? { overall: "desc" as const } : sort === "lowest" ? { overall: "asc" as const } : { helpfulCount: "desc" as const };
  const reviews = await prisma.review.findMany({ where: { generationId: id, status: "APPROVED", deletedAt: null, overall: { gte: Number(sp.get("minRating")) || 1 } }, include: { ratings: true, media: { orderBy: { position: "asc" } }, user: { select: AUTHOR_SELECT } }, orderBy, take: 100 });
  if (sort === "helpful") reviews.sort(byMostHelpful());
  return ok(reviews.map((r) => ({ ...r, media: r.media.map(mediaView), userId: undefined, moderationNote: undefined, reportCount: undefined, ...publicAuthor(r.user), user: undefined })));
});

const schema = reviewInputSchema;

/** POST /api/products/:id/reviews — creates a PENDING review (text, ratings, photos, YouTube videos) for moderation. */
export const POST = handler(async (req: Request, { params }: Ctx) => {
  await limit(req, "review", 5, 3600);
  const u = await authed();
  if (!u.emailVerified) throw new ApiError(403, "email_unverified", "Please verify your email before posting reviews");
  const { id } = await params;
  const b = await parseBody(req, schema);
  const media = buildReviewMedia(b.photos, b.videos);
  const gen = await prisma.shoeGeneration.findFirst({ where: { id, publishStatus: "PUBLISHED", deletedAt: null } });
  if (!gen) throw new ApiError(404, "not_found", "Shoe not found");
  const existing = await prisma.review.findUnique({ where: { userId_generationId: { userId: u.id, generationId: id } } });
  if (existing && !existing.deletedAt) throw new ApiError(409, "already_reviewed", "You have already reviewed this shoe");
  if (existing) await prisma.review.delete({ where: { id: existing.id } }); // a review the runner deleted earlier: start fresh
  const r = await prisma.review.create({
    data: {
      userId: u.id, generationId: id, overall: b.overall, title: b.title, body: b.body, runningExperience: b.runningExperience ?? null, weeklyKm: b.weeklyKm ?? null,
      dateOfUse: b.dateOfUse ? new Date(b.dateOfUse) : null, kmUsed: b.kmUsed ?? null, sizing: b.sizing ?? null, verifiedPurchase: false, status: "PENDING",
      ratings: { create: Object.entries(b.ratings ?? {}).map(([aspect, score]) => ({ aspect, score })) },
      media: { create: media },
    },
  });
  await notifyAdmins("admin.review_reported", `New review awaiting moderation: ${gen.fullName}`, b.title, { link: "/admin/reviews", email: false, dedupeKey: r.id });
  return ok({ id: r.id, status: r.status }, 201);
});
