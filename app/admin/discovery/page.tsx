import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { ActionButton } from "@/components/admin-ui";
import { ImportForm } from "@/components/import-form";
import { Pagination, StatusPill } from "@/components/ui";

export const metadata = { title: "Discovery" };
const STATUSES = ["NEW", "QUEUED", "AUTO_APPLIED", "APPROVED", "REJECTED", "DUPLICATE", "INVALID", "IGNORED"];
const TYPES = ["NEW_PRODUCT", "NEW_GENERATION", "UPCOMING_RELEASE", "NEW_COLOURWAY", "SPEC_UPDATE", "DESCRIPTION_UPDATE", "DISCONTINUED", "NEW_LISTING", "ANNOUNCEMENT"];

export default async function Discovery({ searchParams }: { searchParams: Promise<{ status?: string; type?: string; source?: string; page?: string }> }) {
  await requirePermission("data.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where = { ...(sp.status ? { status: sp.status as never } : { status: { not: "IGNORED" as const } }), ...(sp.type ? { type: sp.type as never } : {}), ...(sp.source ? { dataSourceId: sp.source } : {}) };
  const [items, total, sources, retailers, byType] = await Promise.all([
    prisma.discoveryRecord.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * 40, take: 40, include: { dataSource: { select: { name: true } }, matchedGeneration: { select: { fullName: true, slug: true } } } }),
    prisma.discoveryRecord.count({ where }),
    prisma.dataSource.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.retailer.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.discoveryRecord.groupBy({ by: ["type"], _count: true }),
  ]);
  const qs = (o: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ ...sp, ...o }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <div className="space-y-6">
      <AdminHeader title="Product discovery" subtitle="Everything our connectors found: new products, generations, upcoming launches, colourways, spec and description updates, discontinuations and new retailer listings. Duplicate payloads are stored once per source." actions={<><ActionButton url="/api/admin/jobs/run" body={{ jobType: "PRODUCT_DISCOVERY" }} label="Run product discovery" className="btn-dark btn-sm" done="Queued" /><ActionButton url="/api/admin/jobs/run" body={{ jobType: "BRAND_MONITOR" }} label="Run brand monitoring" done="Queued" /></>} />
      <Panel title="Manual import & editorial submission"><div className="p-5"><ImportForm retailers={retailers.map((r) => [r.id, r.name])} /></div></Panel>
      <div className="flex flex-wrap gap-1.5 text-xs">
        <Link href="/admin/discovery" className={`chip ${!sp.status && !sp.type ? "chip-on" : ""}`}>All</Link>
        {STATUSES.map((s) => <Link key={s} href={qs({ status: sp.status === s ? undefined : s, page: undefined })} className={`chip ${sp.status === s ? "chip-on" : ""}`}>{s.replace(/_/g, " ").toLowerCase()}</Link>)}
      </div>
      <div className="flex flex-wrap gap-1.5 text-xs">
        {TYPES.map((t) => <Link key={t} href={qs({ type: sp.type === t ? undefined : t, page: undefined })} className={`chip ${sp.type === t ? "chip-on" : ""}`}>{t.replace(/_/g, " ").toLowerCase()} <span className="text-muted">{byType.find((b) => b.type === t)?._count ?? 0}</span></Link>)}
        <form className="ml-auto"><select name="source" defaultValue={sp.source ?? ""} className="input w-auto py-1 text-xs" aria-label="Filter by source">{[["", "All sources"], ...sources.map((s) => [s.id, s.name])].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><button className="btn-ghost btn-sm ml-1">Filter</button></form>
      </div>
      <Panel title={`${total} records`}>
        <Table head={["Discovered", "Type", "Raw title", "Parsed identity", "Matched", "Issues", "Source", "Status"]} empty="No discovery records match.">
          {items.map((d) => (
            <tr key={d.id}>
              <td className="whitespace-nowrap text-xs">{formatDateTime(d.createdAt)}</td>
              <td className="text-xs">{d.type.replace(/_/g, " ").toLowerCase()}</td>
              <td className="max-w-[260px] text-xs">{d.sourceUrl ? <a href={d.sourceUrl} target="_blank" rel="noopener nofollow" className="hover:text-accent">{d.rawTitle}</a> : d.rawTitle}</td>
              <td className="text-xs">{d.parsedModel ?? "—"} {d.parsedGeneration && <b>{d.parsedGeneration}</b>}{d.confidence && <span className="text-muted"> · {Math.round(Number(d.confidence) * 100)}%</span>}</td>
              <td className="text-xs">{d.matchedGeneration ? <Link href={`/shoe/${d.matchedGeneration.slug}`} className="link">{d.matchedGeneration.fullName}</Link> : "—"}</td>
              <td className="max-w-[160px] text-[11px] text-muted">{(d.validationIssues as string[]).join(", ") || "—"}</td>
              <td className="text-xs text-muted">{d.dataSource.name}</td>
              <td><StatusPill status={d.status} /></td>
            </tr>
          ))}
        </Table>
      </Panel>
      <Pagination page={page} pages={Math.ceil(total / 40)} hrefFor={(p) => qs({ page: String(p) })} />
    </div>
  );
}
