import { handler, ok } from "@/lib/api";
import { prisma } from "@/lib/db";
import { publicWhere } from "@/lib/catalog";
export const GET = handler(async () => {
  const brands = await prisma.brand.findMany({ where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" }, include: { models: { where: { deletedAt: null }, select: { _count: { select: { generations: { where: publicWhere } } } } } } });
  return ok(brands.map((b) => ({ slug: b.slug, name: b.name, country: b.country, officialUrl: b.officialUrl, generations: b.models.reduce((s, m) => s + m._count.generations, 0) })));
});
