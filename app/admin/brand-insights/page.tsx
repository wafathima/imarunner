import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { AdminHeader, Panel } from "@/components/admin-page";
import { BarList } from "@/components/charts";
import { Stat } from "@/components/ui";
export const metadata = { title: "Brand insights" };

export default async function BrandInsights({ searchParams }: { searchParams: Promise<{ brand?: string; days?: string }> }) {
  await requirePermission("analytics.view");
  const sp = await searchParams;
  const days = [30, 90, 365].includes(Number(sp.days)) ? Number(sp.days) : 30;
  const brands = await prisma.brand.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } });
  const brand = brands.find((b) => b.slug === sp.brand) ?? brands[0];
  const since = new Date(Date.now() - days * 86400_000);
  const gens = await prisma.shoeGeneration.findMany({ where: { model: { brandId: brand.id }, deletedAt: null }, select: { id: true, fullName: true } });
  const ids = gens.map((g) => g.id);
  const [views, viewsBy, compared, wish, clicks, reviews, sizing] = await Promise.all([
    prisma.analyticsEvent.count({ where: { type: "shoe_view", entityId: { in: ids }, createdAt: { gte: since } } }),
    prisma.analyticsEvent.groupBy({ by: ["entityId"], where: { type: "shoe_view", entityId: { in: ids }, createdAt: { gte: since } }, _count: true }),
    prisma.$queryRaw<{ label: string; value: number }[]>`
      SELECT g2."fullName" label, count(*)::int value FROM comparison_items a
      JOIN comparison_items b ON b."comparisonId" = a."comparisonId" AND b."generationId" <> a."generationId"
      JOIN comparisons c ON c.id = a."comparisonId" JOIN shoe_generations g2 ON g2.id = b."generationId" JOIN shoe_models m2 ON m2.id = g2."modelId"
      WHERE a."generationId" = ANY(${ids}) AND m2."brandId" <> ${brand.id} AND c."createdAt" > ${since}
      GROUP BY 1 ORDER BY 2 DESC LIMIT 10`,
    prisma.wishlistItem.count({ where: { generationId: { in: ids }, createdAt: { gte: since } } }),
    prisma.$queryRaw<{ label: string; value: number }[]>`SELECT r.name label, count(*)::int value FROM affiliate_clicks a JOIN retailers r ON r.id = a."retailerId" WHERE a."generationId" = ANY(${ids}) AND a."createdAt" > ${since} GROUP BY 1 ORDER BY 2 DESC`,
    prisma.review.aggregate({ where: { generationId: { in: ids }, status: "APPROVED" }, _avg: { overall: true }, _count: true }),
    prisma.review.groupBy({ by: ["sizing"], where: { generationId: { in: ids }, status: "APPROVED", sizing: { not: null } }, _count: true }),
  ]);
  const name = new Map(gens.map((g) => [g.id, g.fullName]));
  const topViewed = viewsBy.map((v) => ({ label: name.get(v.entityId ?? "") ?? "—", value: v._count })).sort((a, b) => b.value - a.value).slice(0, 10);
  return (
    <div className="space-y-6">
      <AdminHeader title={`Brand insights — ${brand.name}`} subtitle="Aggregated, privacy-safe research behaviour for a brand's shoes. Suitable to share with brand partners (no personal data)." actions={<div className="flex gap-1">{[30, 90, 365].map((d) => <Link key={d} href={`?brand=${brand.slug}&days=${d}`} className={`chip ${d === days ? "chip-on" : ""}`}>{d} d</Link>)}</div>} />
      <div className="flex flex-wrap gap-1.5 text-xs">{brands.map((b) => <Link key={b.id} href={`?brand=${b.slug}&days=${days}`} className={`chip ${b.id === brand.id ? "chip-on" : ""}`}>{b.name}</Link>)}</div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Shoe page views" value={views} /><Stat label="Wishlist saves" value={wish} /><Stat label="Retailer click-outs" value={clicks.reduce((s, c) => s + c.value, 0)} />
        <Stat label="Approved reviews" value={reviews._count} /><Stat label="Avg rating" value={reviews._avg.overall ? reviews._avg.overall.toFixed(1) : "—"} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Most viewed models"><div className="p-5"><BarList title="Most viewed" data={topViewed} /></div></Panel>
        <Panel title="Competitor shoes runners compare against"><div className="p-5"><BarList title="Compared against" data={compared} /></div></Panel>
        <Panel title="Click-outs by retailer"><div className="p-5"><BarList title="Click-outs" data={clicks} /></div></Panel>
        <Panel title="Sizing feedback from reviews"><div className="p-5"><BarList title="Sizing" data={sizing.map((s) => ({ label: s.sizing === "small" ? "Runs small" : s.sizing === "large" ? "Runs large" : "True to size", value: s._count }))} /></div></Panel>
      </div>
    </div>
  );
}
