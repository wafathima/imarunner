import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { cardsWhere, publicWhere } from "@/lib/catalog";
import { appUrl } from "@/lib/env";
import { formatINR, timeAgo } from "@/lib/format";
import { ProductGrid } from "@/components/product-card";
import { Breadcrumbs, EmptyState, PageHeader, Badge } from "@/components/ui";

export const metadata: Metadata = { title: "Running shoe deals & price drops", description: "Genuine running shoe price drops in India, measured against recorded price history — not inflated MRPs.", alternates: { canonical: "/deals" } };
export const revalidate = 300;

export default async function Deals() {
  const [drops, discounted] = await Promise.all([
    prisma.priceHistory.findMany({ where: { genuineDrop: true, recordedAt: { gte: new Date(Date.now() - 30 * 86400_000) }, generation: publicWhere, listing: { status: "ACTIVE" } }, include: { generation: true, retailer: true, listing: true }, orderBy: [{ recordedAt: "desc" }], take: 40 }),
    cardsWhere({ lowestPrice: { not: null }, lowestPriceMrp: { not: null } }, [{ lowestPrice: "asc" }], 24),
  ]);
  const withDiscount = discounted.filter((s) => s.mrp && s.price && s.mrp > s.price).sort((a, b) => (1 - b.price! / b.mrp!) - (1 - a.price! / a.mrp!));
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Deals" }]} />
      <PageHeader eyebrow="Deals" title="Running shoe deals" subtitle="A “genuine drop” means the new price is at least 10% below the median of prices we recorded over the previous 30 days — not just a discount off MRP." />
      <section>
        <h2 className="mb-4 text-xl font-bold">Genuine price drops (30 days)</h2>
        {drops.length ? (
          <div className="card divide-y divide-line">
            {drops.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div><Link href={`/shoe/${d.generation!.slug}`} className="font-semibold hover:text-accent">{d.generation!.fullName}</Link><p className="text-xs text-muted">{d.retailer.name} · recorded {timeAgo(d.recordedAt)} · <Link href={`/price-history/${d.generation!.slug}`} className="link">history</Link></p></div>
                <div className="flex items-center gap-3"><Badge tone="good">−{Number(d.dropPct)}% vs 30-day median</Badge><span className="font-display text-lg font-bold">{formatINR(Number(d.price))}</span><a href={`/go/${d.listingId}`} rel="sponsored nofollow noopener" target="_blank" className="btn-primary btn-sm">View ↗</a></div>
              </div>
            ))}
          </div>
        ) : <EmptyState icon="₹" title="No genuine drops detected" body="Drops are detected automatically during price synchronisation. None qualify in the last 30 days — or no retailer integration is connected yet." />}
      </section>
      <section className="mt-14">
        <h2 className="mb-4 text-xl font-bold">Biggest discounts off MRP (verified prices)</h2>
        {withDiscount.length ? <ProductGrid items={withDiscount} /> : <EmptyState title="No verified discounts yet" />}
      </section>
    </div>
  );
}
