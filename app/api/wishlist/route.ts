import { z } from "zod";
import { ApiError, authed, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";

async function myWishlist(userId: string) {
  return (await prisma.wishlist.findFirst({ where: { userId }, orderBy: { createdAt: "asc" } })) ?? prisma.wishlist.create({ data: { userId } });
}

/** GET /api/wishlist */
export const GET = handler(async () => {
  const u = await authed();
  const w = await myWishlist(u.id);
  const items = await prisma.wishlistItem.findMany({ where: { wishlistId: w.id }, include: { generation: { select: { id: true, slug: true, fullName: true, lowestPrice: true } } }, orderBy: { createdAt: "desc" } });
  return ok({ id: w.id, items });
});

/** POST /api/wishlist { generationId, preferredSize? } */
export const POST = handler(async (req: Request) => {
  const u = await authed();
  const b = await parseBody(req, z.object({ generationId: z.string().min(1).max(40), preferredSize: z.string().max(10).optional() }));
  const gen = await prisma.shoeGeneration.findFirst({ where: { id: b.generationId, publishStatus: "PUBLISHED", deletedAt: null } });
  if (!gen) throw new ApiError(404, "not_found", "Shoe not found");
  const w = await myWishlist(u.id);
  const item = await prisma.wishlistItem.upsert({ where: { wishlistId_generationId: { wishlistId: w.id, generationId: gen.id } }, create: { wishlistId: w.id, generationId: gen.id, preferredSize: b.preferredSize }, update: { preferredSize: b.preferredSize } });
  return ok(item, 201);
});
