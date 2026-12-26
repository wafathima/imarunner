import { ApiError, authorize, handler, ok } from "@/lib/api";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/db";

/** DELETE — remove one photo/video from a review (e.g. not the shoe, shows a face, off-topic). */
export const DELETE = handler(async (_req: Request, { params }: { params: Promise<{ id: string; mediaId: string }> }) => {
  const u = await authorize("reviews.moderate");
  const { id, mediaId } = await params;
  const m = await prisma.reviewMedia.findUnique({ where: { id: mediaId } });
  if (!m || m.reviewId !== id) throw new ApiError(404, "not_found", "Media not found");
  await prisma.reviewMedia.delete({ where: { id: mediaId } });
  await audit(u.id, "review.media_remove", "review", id, { mediaId, kind: m.kind, url: m.url, youtubeId: m.youtubeId }, null);
  return ok({ removed: true });
});
