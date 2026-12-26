import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { dashboardMetrics, dataHealth } from "@/lib/admin/metrics";
import { formatDateTime, formatINR, timeAgo } from "@/lib/format";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { ActionButton } from "@/components/admin-ui";
import { ColumnChart } from "@/components/charts";
import { Badge, Stat, StatusPill } from "@/components/ui";

export const metadata = { title: "Shoe Data Intelligence" };

export default async function DataIntelligence() {
  await requirePermission("data.view");
  const [m, health, discoveries, queue, specChanges, priceChanges, syncs, failed, growth] = await Promise.all([
    dashboardMetrics(),
    dataHealth(),
    prisma.discoveryRecord.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { dataSource: { select: { name: true } } } }),
    prisma.verificationQueueItem.findMany({ where: { status: "PENDING" }, orderBy: [{ priority: "desc" }, { createdAt: "asc" }], take: 6 }),
    prisma.verificationQueueItem.findMany({ where: { changeType: "SPEC_CHANGE" }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.priceHistory.findMany({ orderBy: { recordedAt: "desc" }, take: 8, include: { retailer: true, generation: { select: { fullName: true, slug: true } } } }),
    prisma.syncJob.findMany({ where: { jobType: { notIn: ["EMAIL_DISPATCH", "SCHEDULED_PUBLISH", "PRICE_ALERTS"] } }, orderBy: { createdAt: "desc" }, take: 12, include: { dataSource: { select: { name: true } } } }),
    prisma.syncJob.findMany({ where: { status: "FAILED" }, orderBy: { createdAt: "desc" }, take: 6, include: { dataSource: { select: { name: true } } } }),
    prisma.$queryRaw<{ d: Date; n: number }[]>`SELECT date_trunc('day', "createdAt") d, count(*)::int n FROM discovery_records WHERE "createdAt" > now() - interval '30 days' AND status <> 'IGNORED' GROUP BY 1 ORDER BY 1`,
  ]);
  const c = m.cards;
  const days = Array.from({ length: 30 }, (_, i) => { const d = new Date(Date.now() - (29 - i) * 86400_000); d.setHours(0, 0, 0, 0); return d; });
  const growthSeries = days.map((d) => ({ label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), value: growth.find((g) => new Date(g.d).toDateString() === d.toDateString())?.n ?? 0 }));
  return (
    <div className="space-y-8">
      <AdminHeader
        title="Shoe Data Intelligence"
        subtitle={<>Automated discovery, validation and synchronisation. Last successful sync: <b>{m.lastSuccessfulSync ? `${timeAgo(m.lastSuccessfulSync.at)} (${m.lastSuccessfulSync.source ?? m.lastSuccessfulSync.jobType})` : "never — no data source has synced yet"}</b>. Worker: <b className={m.worker.alive ? "text-good" : "text-bad"}>{m.worker.alive ? "running" : "offline"}</b>.</>}
        actions={<><ActionButton url="/api/admin/jobs/run" body={{ jobType: "PRODUCT_DISCOVERY" }} label="Run discovery now" className="btn-dark btn-sm" done="Discovery queued" /><ActionButton url="/api/admin/jobs/run" body={{ jobType: "PRICE_SYNC" }} label="Sync prices now" done="Price sync queued" /></>}
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Total brands" value={c.brands} href="/admin/brands" />
        <Stat label="Total shoe models" value={c.models} href="/admin/products" />
        <Stat label="Total generations" value={c.generations} href="/admin/products" />
        <Stat label="Discovered today" value={c.discoveredToday} hint={`${c.newReleasesToday} new releases/generations`} href="/admin/discovery" />
        <Stat label="Pending verification" value={c.pending} tone={c.pending ? "warn" : undefined} href="/admin/approvals" />
        <Stat label="Prices updated today" value={c.pricesUpdatedToday} href="/admin/prices" />
        <Stat label="Price drops today" value={c.dropsToday} hint="genuine vs 30-day median" />
        <Stat label="Missing key specs" value={c.missingSpecs} tone={c.missingSpecs ? "warn" : undefined} href="/admin/specifications?filter=missing" />
        <Stat label="Failed jobs (24 h)" value={c.failedJobs24h} tone={c.failedJobs24h ? "bad" : undefined} href="/admin/jobs?status=FAILED" />
        <Stat label="Outdated records" value={c.outdatedGenerations + c.staleListings} hint={`${c.staleListings} stale listings · ${c.outdatedGenerations} unverified & old`} tone={c.outdatedGenerations + c.staleListings ? "warn" : undefined} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="1 · Product discovery" actions={<Link href="/admin/discovery" className="text-xs text-accent">All discoveries →</Link>}>
          <div className="px-5 pt-4"><p className="mb-2 text-xs text-muted">Discoveries per day (30 days, excluding ignored)</p><ColumnChart title="Discoveries per day" data={growthSeries} height={90} /></div>
          <Table head={["When", "Type", "Title", "Source", "Status"]} empty="No products discovered yet — connect a data source and run discovery.">
            {discoveries.map((d) => <tr key={d.id}><td className="whitespace-nowrap text-xs">{timeAgo(d.createdAt)}</td><td className="text-xs">{d.type.replace(/_/g, " ").toLowerCase()}</td><td className="max-w-[240px] truncate">{d.rawTitle}</td><td className="text-xs text-muted">{d.dataSource.name}</td><td><StatusPill status={d.status} /></td></tr>)}
          </Table>
        </Panel>
        <Panel title="2 · Verification queue" actions={<Link href="/admin/approvals" className="text-xs text-accent">Review queue ({c.pending}) →</Link>}>
          <Table head={["Change", "Item", "Mode", "Age"]} empty="Queue is empty.">
            {queue.map((q) => <tr key={q.id}><td className="text-xs">{q.changeType.replace(/_/g, " ").toLowerCase()}</td><td className="max-w-[280px] truncate"><Link href={`/admin/approvals?id=${q.id}`} className="hover:text-accent">{q.title}</Link></td><td><Badge tone={q.mode === "EDITORIAL" ? "accent" : "warn"}>{q.mode.toLowerCase()}</Badge></td><td className="text-xs text-muted">{timeAgo(q.createdAt)}</td></tr>)}
          </Table>
        </Panel>
        <Panel title="3 · Specification changes" actions={<Link href="/admin/specifications" className="text-xs text-accent">History →</Link>}>
          <Table head={["Proposal", "Fields", "Status"]} empty="No specification changes detected yet.">
            {specChanges.map((q) => { const ch = ((q.proposedData as { changes?: { field: string; previous: unknown; next: unknown; conflict: boolean }[] }).changes ?? []); return <tr key={q.id}><td className="max-w-[260px] truncate">{q.title}</td><td className="text-xs">{ch.map((x) => <div key={x.field}><b>{x.field}</b>: <span className="text-muted line-through">{JSON.stringify(x.previous)}</span> → {JSON.stringify(x.next)} {x.conflict && <Badge tone="warn">conflict</Badge>}</div>)}</td><td><StatusPill status={q.status} /></td></tr>; })}
          </Table>
        </Panel>
        <Panel title="4 · Price monitoring" actions={<Link href="/admin/prices" className="text-xs text-accent">All prices →</Link>}>
          <Table head={["When", "Shoe", "Retailer", "Change"]} empty="No prices recorded yet. Prices arrive from connected retailer integrations only.">
            {priceChanges.map((p) => <tr key={p.id}><td className="whitespace-nowrap text-xs">{timeAgo(p.recordedAt)}</td><td className="max-w-[200px] truncate">{p.generation ? <Link href={`/price-history/${p.generation.slug}`} className="hover:text-accent">{p.generation.fullName}</Link> : "Unmatched listing"}</td><td className="text-xs">{p.retailer.name}</td><td className="whitespace-nowrap text-xs">{p.previousPrice ? `${formatINR(Number(p.previousPrice))} → ` : "new · "}<b>{formatINR(Number(p.price))}</b>{p.genuineDrop && <Badge tone="good" className="ml-1">genuine drop</Badge>}</td></tr>)}
          </Table>
        </Panel>
        <Panel title="5 · Source management & reliability" actions={<Link href="/admin/integrations" className="text-xs text-accent">Manage →</Link>}>
          <Table head={["Source", "Status", "Success (30 d)", "Last success"]}>
            {m.reliability.map((r) => <tr key={r.id}><td className="max-w-[220px] truncate text-xs">{r.name}</td><td><StatusPill status={r.state} text={r.label} /></td><td className="text-xs">{r.rate === null ? <span className="text-muted">no runs{r.skipped ? ` (${r.skipped} skipped)` : ""}</span> : `${r.rate}% (${r.ok}/${r.ok + r.failed})`}</td><td className="text-xs text-muted">{r.lastSuccessAt ? timeAgo(r.lastSuccessAt) : "never"}</td></tr>)}
          </Table>
        </Panel>
        <Panel title="6 · Sync history" actions={<Link href="/admin/jobs" className="text-xs text-accent">All jobs →</Link>}>
          <Table head={["Job", "Source", "Started", "Done", "Proc.", "Upd.", "Err.", "Status"]} empty="No jobs have run yet. Start the worker (`npm run worker`) or trigger a job.">
            {syncs.map((s) => <tr key={s.id}><td className="text-xs"><Link href={`/admin/jobs/${s.id}`} className="hover:text-accent">{s.jobType.replace(/_/g, " ").toLowerCase()}</Link></td><td className="max-w-[140px] truncate text-xs text-muted">{s.dataSource?.name ?? "—"}</td><td className="whitespace-nowrap text-xs">{formatDateTime(s.startedAt)}</td><td className="whitespace-nowrap text-xs">{formatDateTime(s.completedAt)}</td><td className="text-xs">{s.recordsProcessed}</td><td className="text-xs">{s.recordsUpdated + s.recordsCreated}</td><td className="text-xs">{s.errorCount}</td><td><StatusPill status={s.status} /></td></tr>)}
          </Table>
        </Panel>
        <Panel title="7 · Failed jobs">
          <Table head={["Job", "Source", "When", "Error", ""]} empty="No failed jobs. 🎉">
            {failed.map((s) => <tr key={s.id}><td className="text-xs">{s.jobType.replace(/_/g, " ").toLowerCase()}</td><td className="text-xs text-muted">{s.dataSource?.name ?? "—"}</td><td className="text-xs">{timeAgo(s.createdAt)}</td><td className="max-w-[240px] truncate text-xs text-bad" title={s.errorMessage ?? ""}>{s.errorMessage}</td><td><ActionButton url={`/api/admin/sync-jobs/${s.id}/retry`} label="Retry" done="Retry queued" /></td></tr>)}
          </Table>
        </Panel>
        <Panel title="8 · Data health">
          <ul className="divide-y divide-line text-sm">
            {[
              ["Generations without any specification", health.missingSpec.length, "/admin/specifications?filter=missing"],
              ["Generations missing weight", health.missingWeight, "/admin/specifications?filter=missing"],
              ["Generations missing heel drop", health.missingDrop, "/admin/specifications?filter=missing"],
              ["Unverified / pending generations", health.unverified, "/admin/products?verification=PENDING"],
              ["Conflicting specifications", health.conflicts.length, "/admin/approvals?type=SPEC_CHANGE"],
              ["Broken retailer links", health.brokenLinks.length, "/admin/retailers?status=BROKEN_LINK"],
              ["Invalid URLs rejected (7 d)", health.invalidUrls, "/admin/jobs"],
              ["Validation errors (7 d)", health.validationErrors7d, "/admin/jobs"],
              ["Stale listings (not checked recently)", health.staleListings, "/admin/retailers"],
              ["Possible duplicate products", health.dupCandidates.length, "#duplicates"],
            ].map(([l, n, h]) => <li key={String(l)} className="flex items-center justify-between px-5 py-2.5"><Link href={String(h)} className="hover:text-accent">{l}</Link><span className={`font-semibold tabular-nums ${Number(n) ? "text-warn" : "text-good"}`}>{n}</span></li>)}
          </ul>
          {health.dupCandidates.length > 0 && <div id="duplicates" className="border-t border-line px-5 py-3 text-xs"><p className="mb-1 font-semibold">Possible duplicates (different models, similar names)</p>{health.dupCandidates.map((d) => <p key={d.a + d.b}>{d.an} ↔ {d.bn} <span className="text-muted">({Math.round(d.sim * 100)}%)</span></p>)}</div>}
        </Panel>
      </div>
    </div>
  );
}
