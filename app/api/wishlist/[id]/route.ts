import { authed, handler, ok } from "@/lib/api";
import { prisma } from "@/lib/db";

/** DELETE /api/wishlist/:id — id may be a wishlist item id or a generation id. */
export const DELETE = handler(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authed();
  const { id } = await params;
  const r = await prisma.wishlistItem.deleteMany({ where: { wishlist: { userId: u.id }, OR: [{ id }, { generationId: id }] } });
  return ok({ removed: r.count });
});
