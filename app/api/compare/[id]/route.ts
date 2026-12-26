import { ApiError, handler, ok } from "@/lib/api";
import { prisma } from "@/lib/db";
import { compareShoesData, toCompareShoe } from "@/lib/catalog";
import { buildComparison } from "@/lib/compare";

/** GET /api/compare/:shareKey */
export const GET = handler(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const c = await prisma.comparison.findUnique({ where: { shareKey: id }, include: { items: { orderBy: { position: "asc" } } } });
  if (!c) throw new ApiError(404, "not_found", "Comparison not found");
  const gens = await compareShoesData(c.items.map((i) => i.generationId));
  return ok({ shareKey: c.shareKey, title: c.title, shoes: gens.map((g) => ({ id: g.id, slug: g.slug, fullName: g.fullName })), comparison: gens.length >= 2 ? buildComparison(gens.map(toCompareShoe)) : null });
});
