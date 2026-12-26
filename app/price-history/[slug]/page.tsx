import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { publicWhere } from "@/lib/catalog";
import { appUrl } from "@/lib/env";
import { priceStats } from "@/lib/prices";
import { formatDateTime, formatINR, timeAgo } from "@/lib/format";
import { LineChart, type Series } from "@/components/charts";
import { Breadcrumbs, EmptyState, PageHeader, Badge } from "@/components/ui";

type P = { params: Promise<{ slug: string }> };

export const revalidate = 300;
/** Pages are built on first visit, then served from cache. */
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const g = await prisma.shoeGeneration.findFirst({ where: { slug: (await params).slug, ...publicWhere } });
  if (!g) return { title: "Not found" };
  return { title: `${g.fullName} price history`, description: `Recorded price history for the ${g.fullName} across Indian retailers — lowest observed, highest observed and average.`, alternates: { canonical: `/price-history/${g.slug}` } };
}

export default async function PriceHistoryPage({ params }: P) {
  const g = await prisma.shoeGeneration.findFirst({ where: { slug: (await params).slug, ...publicWhere } });
  if (!g) notFound();
  const rows = await prisma.priceHistory.findMany({ where: { generationId: g.id }, include: { retailer: true }, orderBy: { recordedAt: "asc" } });
  const retailers = [...new Map(rows.map((r) => [r.retailerId, r.retailer])).values()].sort((a, b) => a.slug.localeCompare(b.slug));
  const allRetailers = await prisma.retailer.findMany({ orderBy: { slug: "asc" }, select: { id: true } });
  const series: Series[] = retailers.map((r) => ({ key: r.id, name: r.name, slot: allRetailers.findIndex((x) => x.id === r.id), points: rows.filter((x) => x.retailerId === r.id).map((x) => ({ t: x.recordedAt.getTime(), v: Number(x.price) })) }));
  const st = priceStats(rows.map((r) => ({ price: Number(r.price), recordedAt: r.recordedAt })));
  const perRetailer = retailers.map((r) => ({ r, s: priceStats(rows.filter((x) => x.retailerId === r.id).map((x) => ({ price: Number(x.price), recordedAt: x.recordedAt }))) }));
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Running shoes", href: "/running-shoes" }, { name: g.name, href: `/shoe/${g.slug}` }, { name: "Price history" }]} />
      <PageHeader eyebrow="Price history" title={g.fullName} subtitle="Every point below is a price we actually recorded from a connected retailer source. Statistics use only these records." />
      {rows.length ? (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
            {[
              ["Current verified", g.lowestPrice ? formatINR(Number(g.lowestPrice)) : "No current price"],
              ["Previous recorded", formatINR(st.previous)],
              ["Lowest observed", formatINR(st.lowestObserved)],
              ["Highest observed", formatINR(st.highestObserved)],
              ["Average recorded", formatINR(st.average)],
              ["Last movement", st.movementPct === null ? "—" : `${st.movementPct > 0 ? "▲" : st.movementPct < 0 ? "▼" : "■"} ${Math.abs(st.movementPct)}%`],
            ].map(([l, v]) => <div key={l} className="card p-4"><p className="text-xs text-muted">{l}</p><p className="mt-1 font-display text-xl font-bold">{v}</p></div>)}
          </div>
          <p className="mt-3 text-xs text-muted">“Lowest observed” is the lowest price I’m a Runner recorded since {st.firstObservedAt?.toLocaleDateString("en-IN")} — not a market-wide all-time low. Last checked {timeAgo(g.lastPriceCheckAt)}.</p>
          <div className="card mt-6 p-5"><LineChart title={`${g.fullName} recorded prices by retailer`} series={series} step format={(v) => `₹${Math.round(v).toLocaleString("en-IN")}`} /></div>
          <div className="card mt-6 overflow-x-auto">
            <table className="table-x">
              <thead><tr><th>Retailer</th><th className="text-right">Latest</th><th className="text-right">Lowest observed</th><th className="text-right">Highest observed</th><th className="text-right">Records</th></tr></thead>
              <tbody>{perRetailer.map(({ r, s }) => <tr key={r.id}><td>{r.name}</td><td className="text-right">{formatINR(s.current)}</td><td className="text-right">{formatINR(s.lowestObserved)}</td><td className="text-right">{formatINR(s.highestObserved)}</td><td className="text-right">{s.observations}</td></tr>)}</tbody>
            </table>
          </div>
          <h2 className="mb-3 mt-10 text-xl font-bold">All recorded changes</h2>
          <div className="card max-h-[480px] overflow-auto">
            <table className="table-x">
              <thead className="sticky top-0 bg-surface"><tr><th>Recorded</th><th>Retailer</th><th className="text-right">MRP</th><th className="text-right">Price</th><th className="text-right">Discount</th><th>Signal</th><th>Source</th></tr></thead>
              <tbody>{[...rows].reverse().map((r) => (
                <tr key={r.id}><td className="whitespace-nowrap">{formatDateTime(r.recordedAt)}</td><td>{r.retailer.name}</td><td className="text-right">{formatINR(r.mrp ? Number(r.mrp) : null)}</td><td className="text-right font-semibold">{formatINR(Number(r.price))}</td><td className="text-right">{r.discountPct ? `${Number(r.discountPct)}%` : "—"}</td>
                  <td>{r.genuineDrop ? <Badge tone="good">Genuine drop −{Number(r.dropPct)}%</Badge> : r.dropPct ? <Badge>Drop −{Number(r.dropPct)}%</Badge> : null}</td>
                  <td><a href={r.sourceUrl} target="_blank" rel="nofollow noopener" className="link text-xs">listing ↗</a></td></tr>
              ))}</tbody>
            </table>
          </div>
        </>
      ) : (
        <EmptyState icon="₹" title="No price records yet" body={<>I’m a Runner hasn't recorded a verified price for this shoe yet. Records start once a connected retailer integration lists it. <Link className="link" href={`/shoe/${g.slug}`}>Back to {g.name}</Link></>} />
      )}
    </div>
  );
}
