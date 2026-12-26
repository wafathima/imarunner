import { ApiError, handler, ok } from "@/lib/api";
import { prisma } from "@/lib/db";
import { publicWhere } from "@/lib/catalog";
export const GET = handler(async (_req: Request, { params }: { params: Promise<{ slug: string }> }) => {
  const b = await prisma.brand.findFirst({ where: { slug: (await params).slug, deletedAt: null }, include: { models: { where: { deletedAt: null }, include: { generations: { where: publicWhere, select: { id: true, slug: true, fullName: true, generationLabel: true, releaseYear: true, lowestPrice: true } } } } } });
  if (!b) throw new ApiError(404, "not_found", "Brand not found");
  return ok({ slug: b.slug, name: b.name, country: b.country, foundedYear: b.foundedYear, description: b.description, officialUrl: b.officialUrl, models: b.models.map((m) => ({ slug: m.slug, name: m.name, generations: m.generations })) });
});
