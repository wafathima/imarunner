import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";

export const dynamic = "force-dynamic";

/**
 * GET /api/session — the signed-in bits of the UI (avatar, unread count, wishlist hearts, "already reviewed").
 * Loaded in the browser so every public page can be served from the cache.
 */
export async function GET() {
  const user = await getCurrentUser();
  const headers = { "Cache-Control": "private, no-store" };
  if (!user) return Response.json({ user: null, wishlist: [], reviewed: [] }, { headers });
  const [unread, wish, reviews] = await Promise.all([
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
    prisma.wishlistItem.findMany({ where: { wishlist: { userId: user.id } }, select: { generationId: true } }),
    prisma.review.findMany({ where: { userId: user.id, deletedAt: null }, select: { generationId: true } }),
  ]);
  return Response.json({
    user: { initial: (user.name ?? user.email)[0].toUpperCase(), name: user.name, isAdmin: can(user.permissions, "admin.access"), unread, canPreview: user.permissions.includes("data.view") },
    wishlist: wish.map((w) => w.generationId),
    reviewed: reviews.map((r) => r.generationId),
  }, { headers });
}
