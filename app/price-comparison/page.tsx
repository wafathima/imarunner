import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { publicWhere } from "@/lib/catalog";
import { appUrl } from "@/lib/env";
import { formatINR, timeAgo } from "@/lib/format";
import { integrationStatus } from "@/lib/connectors";
import { Breadcrumbs, EmptyState, PageHeader, StatusPill } from "@/components/ui";

export const metadata: Metadata = { title: "Running shoe price comparison", description: "Compare verified running shoe prices across Amazon, Flipkart, Myntra, AJIO, Tata CLiQ and official brand stores.", alternates: { canonical: "/price-comparison" } };
export const revalidate = 300;

export default async function PriceComparison({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q?.trim();
  const [retailers, gens] = await Promise.all([
    prisma.retailer.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, include: { dataSources: true } }),
    prisma.shoeGeneration.findMany({
      where: { ...publicWhere, listings: { some: { status: "ACTIVE", verified: true, price: { not: null } } }, ...(q ? { fullName: { contains: q, mode: "insensitive" } } : {}) },
      include: { listings: { where: { status: "ACTIVE", verified: true, price: { not: null } }, include: { retailer: true } } }, orderBy: { popularityScore: "desc" }, take: 50,
    }),
  ]);
  const cols = retailers.filter((r) => gens.some((g) => g.listings.some((l) => l.retailerId === r.id)));
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Price comparison" }]} />
      <PageHeader eyebrow="Price intelligence" title="Compare prices across retailers" subtitle="Only verified listings from connected, authorised sources. The lowest price in each row is highlighted." />
      <section className="mb-10">
        <h2 className="label">Retailer integrations</h2>
        <div className="flex flex-wrap gap-2">
          {retailers.map((r) => {
            const st = r.dataSources.map(integrationStatus).sort((a) => (a.state === "CONNECTED" ? -1 : 1))[0];
            return <span key={r.id} className="card flex items-center gap-2 px-3 py-2 text-sm">{r.name}<StatusPill status={st?.state ?? "NOT_CONNECTED"} text={st?.label ?? "Not Connected"} /></span>;
          })}
        </div>
      </section>
      <form className="mb-5 max-w-md"><input name="q" defaultValue={q} placeholder="Filter by shoe name…" className="input" aria-label="Filter by shoe name" /></form>
      {gens.length ? (
        <div className="card overflow-x-auto">
          <table className="table-x min-w-[640px]">
            <thead><tr><th className="sticky left-0 bg-surface">Shoe</th>{cols.map((r) => <th key={r.id} className="text-right">{r.name}</th>)}<th className="text-right">Checked</th></tr></thead>
            <tbody>
              {gens.map((g) => {
                const min = Math.min(...g.listings.map((l) => Number(l.price)));
                return (
                  <tr key={g.id}>
                    <td className="sticky left-0 bg-surface font-medium"><Link href={`/shoe/${g.slug}`} className="hover:text-accent">{g.fullName}</Link></td>
                    {cols.map((r) => { const l = g.listings.find((x) => x.retailerId === r.id); return <td key={r.id} className={`text-right ${l && Number(l.price) === min ? "font-bold text-good" : ""}`}>{l ? <a href={`/go/${l.id}`} rel="sponsored nofollow noopener" target="_blank">{formatINR(Number(l.price))}{l.inStock === false ? " (OOS)" : ""}</a> : "—"}</td>; })}
                    <td className="whitespace-nowrap text-right text-xs text-muted">{timeAgo(g.lastPriceCheckAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <EmptyState icon="₹" title="No verified retailer prices yet" body="Connect a retailer integration in Admin → Integrations (Amazon PA-API, Flipkart Affiliate or a partner feed) to start collecting verified prices. We never show placeholder prices." />}
    </div>
  );
}
