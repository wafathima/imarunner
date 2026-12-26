import { ApiError, handler, ok } from "@/lib/api";
import { prisma } from "@/lib/db";
import { priceStats } from "@/lib/prices";
import { findPublicGeneration } from "@/lib/public-product";
/** GET /api/products/:id/price-history?retailer=&days= */
export const GET = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const g = await findPublicGeneration((await params).id);
  if (!g) throw new ApiError(404, "not_found", "Product not found");
  const sp = new URL(req.url).searchParams;
  const days = Math.min(Math.max(Number(sp.get("days")) || 365, 1), 3650);
  const rows = await prisma.priceHistory.findMany({ where: { generationId: g.id, recordedAt: { gte: new Date(Date.now() - days * 86400_000) }, ...(sp.get("retailer") ? { retailer: { slug: sp.get("retailer")! } } : {}) }, include: { retailer: { select: { slug: true, name: true } } }, orderBy: { recordedAt: "asc" } });
  return ok({
    stats: priceStats(rows.map((r) => ({ price: Number(r.price), recordedAt: r.recordedAt }))),
    note: "Statistics use only prices I’m a Runner recorded. 'lowestObserved' is not a market-wide all-time low.",
    records: rows.map((r) => ({ recordedAt: r.recordedAt, retailer: r.retailer, size: r.size, mrp: r.mrp ? Number(r.mrp) : null, price: Number(r.price), discountPct: r.discountPct ? Number(r.discountPct) : null, currency: r.currency, sourceUrl: r.sourceUrl, genuineDrop: r.genuineDrop })),
  });
});
