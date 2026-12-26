import { ApiError, authorize, handler } from "@/lib/api";
import { prisma } from "@/lib/db";
import { dailyCounts } from "@/lib/admin/analytics";

const csv = (rows: Record<string, unknown>[]) => {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  const esc = (v: unknown) => { const s = v === null || v === undefined ? "" : v instanceof Date ? v.toISOString() : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n");
};

/** GET /api/admin/reports/:name.csv — downloadable reports built from live data. */
export const GET = handler(async (req: Request, { params }: { params: Promise<{ name: string }> }) => {
  const name = (await params).name.replace(/\.csv$/, "");
  const sp = new URL(req.url).searchParams;
  const days = Math.min(Math.max(Number(sp.get("days")) || 30, 1), 365);
  let rows: Record<string, unknown>[];
  switch (name) {
    case "affiliate-clicks": await authorize("analytics.view"); rows = await prisma.$queryRaw`SELECT a."createdAt" AS clicked_at, r.name AS retailer, g."fullName" AS shoe, a."referrerPath" AS from_page FROM affiliate_clicks a JOIN retailers r ON r.id=a."retailerId" LEFT JOIN shoe_generations g ON g.id=a."generationId" WHERE a."createdAt" > now() - (${days} || ' days')::interval ORDER BY 1 DESC`; break;
    case "registrations": await authorize("analytics.view"); rows = await dailyCounts("users", days); break;
    case "page-views": await authorize("analytics.view"); rows = await dailyCounts("analytics_events", days); break;
    case "price-history": {
      await authorize("prices.write");
      rows = (await prisma.priceHistory.findMany({ where: { ...(sp.get("q") ? { generation: { fullName: { contains: sp.get("q")!, mode: "insensitive" } } } : {}), ...(sp.get("retailer") ? { retailerId: sp.get("retailer")! } : {}) }, include: { retailer: true, generation: true }, orderBy: { recordedAt: "desc" }, take: 50000 })).map((r) => ({ recorded_at: r.recordedAt, product_id: r.generationId, product: r.generation?.fullName, retailer: r.retailer.name, listing_id: r.listingId, size: r.size, mrp: r.mrp, price: r.price, discount_pct: r.discountPct, currency: r.currency, genuine_drop: r.genuineDrop, source_url: r.sourceUrl }));
      break;
    }
    case "sync-jobs": await authorize("data.view"); rows = (await prisma.syncJob.findMany({ where: { createdAt: { gte: new Date(Date.now() - days * 86400_000) } }, include: { dataSource: true }, orderBy: { createdAt: "desc" } })).map((j) => ({ job: j.jobType, source: j.dataSource?.name, trigger: j.trigger, status: j.status, started: j.startedAt, completed: j.completedAt, processed: j.recordsProcessed, created: j.recordsCreated, updated: j.recordsUpdated, errors: j.errorCount, error: j.errorMessage })); break;
    case "missing-specs": await authorize("data.view"); rows = (await prisma.shoeGeneration.findMany({ where: { deletedAt: null }, include: { specification: true } })).map((g) => ({ generation: g.fullName, verification: g.verificationStatus, weight_g: g.specification?.weightGrams, drop_mm: g.specification?.dropMm, heel_stack_mm: g.specification?.heelStackMm, cushioning: g.specification?.cushioning })); break;
    default: throw new ApiError(404, "unknown_report", "Unknown report");
  }
  return new Response(csv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="imarunner-${name}-${new Date().toISOString().slice(0, 10)}.csv"` } });
});
