import { ApiError, handler, ok } from "@/lib/api";
import { prisma } from "@/lib/db";
import { findPublicGeneration } from "@/lib/public-product";
/** GET /api/products/:id/prices — current verified retailer listings */
export const GET = handler(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const g = await findPublicGeneration((await params).id);
  if (!g) throw new ApiError(404, "not_found", "Product not found");
  const listings = await prisma.retailerListing.findMany({ where: { generationId: g.id, status: { in: ["ACTIVE", "UNAVAILABLE"] }, verified: true }, include: { retailer: true, dataSource: { select: { name: true } } }, orderBy: { price: { sort: "asc", nulls: "last" } } });
  return ok(listings.map((l) => ({ id: l.id, retailer: { slug: l.retailer.slug, name: l.retailer.name }, price: l.price ? Number(l.price) : null, mrp: l.mrp ? Number(l.mrp) : null, currency: l.currency, inStock: l.inStock, sizes: l.sizesAvailable, status: l.status, lastCheckedAt: l.lastCheckedAt, buyUrl: `/go/${l.id}`, source: l.dataSource?.name ?? null })));
});
