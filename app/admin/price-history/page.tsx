import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { formatDateTime, formatINR } from "@/lib/format";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { Pagination } from "@/components/ui";
export const metadata = { title: "Price history" };
export default async function PriceHistoryAdmin({ searchParams }: { searchParams: Promise<{ q?: string; retailer?: string; page?: string }> }) {
  await requirePermission("prices.write");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where = { ...(sp.q ? { generation: { fullName: { contains: sp.q, mode: "insensitive" as const } } } : {}), ...(sp.retailer ? { retailerId: sp.retailer } : {}) };
  const [rows, total, retailers] = await Promise.all([
    prisma.priceHistory.findMany({ where, include: { retailer: true, generation: { select: { fullName: true } }, listing: { select: { externalId: true } } }, orderBy: { recordedAt: "desc" }, skip: (page - 1) * 100, take: 100 }),
    prisma.priceHistory.count({ where }),
    prisma.retailer.findMany({ orderBy: { name: "asc" } }),
  ]);
  const qs = (o: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ ...sp, ...o }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <div className="space-y-6">
      <AdminHeader title="Price history records" subtitle="Append-only record of every verified price change: product, retailer, size, MRP, price, discount, currency, timestamp and source URL." actions={<a href={`/api/admin/reports/price-history${qs({ page: undefined })}`} className="btn-ghost btn-sm">Download CSV</a>} />
      <form className="flex flex-wrap gap-2"><input name="q" defaultValue={sp.q} placeholder="Shoe name…" className="input w-64" aria-label="Shoe" /><select name="retailer" defaultValue={sp.retailer ?? ""} className="input w-auto" aria-label="Retailer"><option value="">All retailers</option>{retailers.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select><button className="btn-ghost">Filter</button></form>
      <Panel title={`${total} records`}>
        <Table head={["Recorded", "Product", "Retailer", "Listing", "Size", "MRP", "Price", "Discount", "Currency", "Source"]} empty="No price records yet.">
          {rows.map((r) => <tr key={r.id}><td className="whitespace-nowrap text-xs">{formatDateTime(r.recordedAt)}</td><td className="text-xs">{r.generation?.fullName ?? "unmatched"}</td><td className="text-xs">{r.retailer.name}</td><td className="font-mono text-[11px]">{r.listing.externalId}</td><td className="text-xs">{r.size ?? "all"}</td><td className="text-xs">{formatINR(r.mrp ? Number(r.mrp) : null)}</td><td className="text-xs font-semibold">{formatINR(Number(r.price))}</td><td className="text-xs">{r.discountPct ? `${Number(r.discountPct)}%` : "—"}</td><td className="text-xs">{r.currency}</td><td><a href={r.sourceUrl} className="link text-xs" target="_blank" rel="noopener nofollow">↗</a></td></tr>)}
        </Table>
      </Panel>
      <Pagination page={page} pages={Math.ceil(total / 100)} hrefFor={(p) => qs({ page: String(p) })} />
    </div>
  );
}
