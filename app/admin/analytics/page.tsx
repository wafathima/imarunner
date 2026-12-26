import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { analyticsSummary, dailyCounts } from "@/lib/admin/analytics";
import { formatINR } from "@/lib/format";
import { AdminHeader, Panel } from "@/components/admin-page";
import { BarList, ColumnChart } from "@/components/charts";
import { Stat } from "@/components/ui";
export const metadata = { title: "Analytics" };
export default async function Analytics({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requirePermission("analytics.view");
  const days = [7, 30, 90].includes(Number((await searchParams).days)) ? Number((await searchParams).days) : 30;
  const [a, regs, views] = await Promise.all([analyticsSummary(days), dailyCounts("users", days), dailyCounts("analytics_events", days)]);
  const posthog = !!process.env.NEXT_PUBLIC_POSTHOG_KEY;
  return (
    <div className="space-y-6">
      <AdminHeader title="Analytics & business intelligence" subtitle={<>First-party, privacy-preserving analytics stored in PostgreSQL. PostHog: <b>{posthog ? "configured" : "Not Connected"}</b>. Revenue figures come only from imported affiliate-network conversion reports.</>} actions={<div className="flex gap-1">{[7, 30, 90].map((d) => <Link key={d} href={`?days=${d}`} className={`chip ${d === days ? "chip-on" : ""}`}>{d} days</Link>)}</div>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        <Stat label="Registrations" value={a.users.registrations} /><Stat label="Active users" value={a.users.activeUsers} /><Stat label="Sessions" value={a.users.sessions} /><Stat label="Returning sessions" value={a.users.returning} />
        <Stat label="Page views" value={a.revenue.views} /><Stat label="Affiliate clicks" value={a.revenue.clicks} /><Stat label="Click-through rate" value={a.revenue.ctr === null ? "—" : `${a.revenue.ctr}%`} /><Stat label="Search success" value={a.product.searchConversion === null ? "—" : `${a.product.searchConversion}%`} hint={`${a.product.searchesTotal} searches`} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Registrations per day" actions={<a className="text-xs text-accent" href={`/api/admin/reports/registrations.csv?days=${days}`}>CSV</a>}><div className="p-5"><ColumnChart title="Registrations per day" data={regs} /></div></Panel>
        <Panel title="Engagement events per day" actions={<a className="text-xs text-accent" href={`/api/admin/reports/page-views.csv?days=${days}`}>CSV</a>}><div className="p-5"><ColumnChart title="Events per day" data={views} /></div></Panel>
        <Panel title="Most viewed shoes"><div className="p-5"><BarList title="Most viewed shoes" data={a.product.topViewed} /></div></Panel>
        <Panel title="Most searched terms"><div className="p-5"><BarList title="Top searches" data={a.product.topSearches} /></div></Panel>
        <Panel title="Most compared products"><div className="p-5"><BarList title="Most compared" data={a.product.compares} /></div></Panel>
        <Panel title="Popular categories (page views)"><div className="p-5"><BarList title="Popular categories" data={a.product.categories} /></div></Panel>
        <Panel title="Affiliate clicks by retailer" actions={<a className="text-xs text-accent" href={`/api/admin/reports/affiliate-clicks.csv?days=${days}`}>CSV</a>}><div className="p-5"><BarList title="Clicks by retailer" data={a.revenue.clicksByRetailer} /></div></Panel>
        <Panel title="Affiliate clicks by brand"><div className="p-5"><BarList title="Clicks by brand" data={a.revenue.clicksByBrand} /></div></Panel>
        <Panel title="Revenue by retailer (imported conversions)"><div className="p-5">{a.revenue.conversions.length ? <BarList title="Commission by retailer" data={a.revenue.conversions.map((c) => ({ label: `${c.label} (${c.value} orders)`, value: c.commission }))} format={(v) => formatINR(v)} /> : <p className="text-sm text-muted">No conversion data imported. Affiliate networks report conversions in their dashboards; import them into <code>affiliate_conversions</code> (see docs/INTEGRATIONS.md). We never estimate revenue.</p>}</div></Panel>
        <Panel title="Product database growth (generations added)" actions={<a className="text-xs text-accent" href="/api/admin/reports/missing-specs.csv">Missing-data CSV</a>}><div className="p-5"><ColumnChart title="Generations added per day" data={a.data.dbGrowth} /></div></Panel>
        <Panel title="Discovery outcomes"><div className="p-5"><BarList title="Discovery outcomes" data={a.data.discoveryByStatus} /></div></Panel>
        <Panel title="Price update frequency" actions={<a className="text-xs text-accent" href={`/api/admin/reports/sync-jobs.csv?days=${days}`}>Sync CSV</a>}><div className="p-5"><ColumnChart title="Price records per day" data={a.data.priceUpdates} /><p className="mt-3 text-xs text-muted">Data validation errors in period: <b>{a.data.validationErrors}</b> · Source reliability: <Link href="/admin/data-intelligence" className="link">Data Intelligence</Link></p></div></Panel>
      </div>
    </div>
  );
}
