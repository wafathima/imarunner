import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { formatDateTime, formatINR, timeAgo } from "@/lib/format";
import { getSetting } from "@/lib/settings";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { ActionButton, ModalForm } from "@/components/admin-ui";
import { Badge, Stat } from "@/components/ui";
export const metadata = { title: "Prices" };
export default async function Prices() {
  await requirePermission("prices.write");
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const staleHours = await getSetting("data.staleListingHours");
  const [recent, listings, countToday, drops7, verifiedPriced, stale] = await Promise.all([
    prisma.priceHistory.findMany({ orderBy: { recordedAt: "desc" }, take: 50, include: { retailer: true, generation: { select: { fullName: true, slug: true } } } }),
    prisma.retailerListing.findMany({ where: { status: { in: ["ACTIVE", "PENDING_MATCH"] } }, include: { retailer: true }, orderBy: { title: "asc" }, take: 500 }),
    prisma.priceHistory.count({ where: { recordedAt: { gte: today } } }),
    prisma.priceHistory.count({ where: { genuineDrop: true, recordedAt: { gte: new Date(Date.now() - 7 * 86400_000) } } }),
    prisma.shoeGeneration.count({ where: { lowestPrice: { not: null } } }),
    prisma.retailerListing.count({ where: { status: "ACTIVE", OR: [{ lastCheckedAt: null }, { lastCheckedAt: { lt: new Date(Date.now() - staleHours * 3600_000) } }] } }),
  ]);
  return (
    <div className="space-y-6">
      <AdminHeader title="Price monitoring" subtitle={`Prices update automatically from verified retailer sources. A generation shows a price only when a verified, active listing was checked within ${staleHours} hours.`} actions={<><ActionButton url="/api/admin/jobs/run" body={{ jobType: "PRICE_SYNC" }} label="Run price sync" className="btn-dark btn-sm" done="Queued" />{listings.length > 0 && <ModalForm title="Record a price from an authorised source" trigger="Record price manually" url="/api/admin/prices" fields={[{ name: "listingId", label: "Listing", type: "select", required: true, options: listings.map((l) => [l.id, `${l.retailer.name} · ${l.title.slice(0, 70)}`]) }, { name: "price", label: "Selling price (₹)", type: "number", required: true }, { name: "mrp", label: "MRP (₹)", type: "number" }, { name: "inStock", label: "In stock", type: "checkbox" }, { name: "sourceNote", label: "Source (partner sheet, date…)", type: "text", required: true }]} initial={{ inStock: true, currency: "INR" }} />}</>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4"><Stat label="Price records today" value={countToday} /><Stat label="Genuine drops (7 d)" value={drops7} /><Stat label="Generations with verified price" value={verifiedPriced} /><Stat label="Stale active listings" value={stale} tone={stale ? "warn" : undefined} /></div>
      <Panel title="Recent price changes" actions={<Link href="/admin/price-history" className="text-xs text-accent">Full history →</Link>}>
        <Table head={["Recorded", "Shoe", "Retailer", "Previous", "Price", "MRP", "Discount", "Signal"]} empty="No prices recorded. Connect a retailer integration to begin.">
          {recent.map((p) => <tr key={p.id}><td className="whitespace-nowrap text-xs">{formatDateTime(p.recordedAt)}</td><td className="text-xs">{p.generation?.fullName ?? <span className="text-warn">unmatched</span>}</td><td className="text-xs">{p.retailer.name}</td><td className="text-xs">{formatINR(p.previousPrice ? Number(p.previousPrice) : null)}</td><td className="text-xs font-semibold">{formatINR(Number(p.price))}</td><td className="text-xs">{formatINR(p.mrp ? Number(p.mrp) : null)}</td><td className="text-xs">{p.discountPct ? `${Number(p.discountPct)}%` : "—"}</td><td>{p.genuineDrop ? <Badge tone="good">genuine −{Number(p.dropPct)}%</Badge> : p.dropPct ? <Badge>−{Number(p.dropPct)}%</Badge> : <span className="text-xs text-muted">{timeAgo(p.recordedAt)}</span>}</td></tr>)}
        </Table>
      </Panel>
    </div>
  );
}
