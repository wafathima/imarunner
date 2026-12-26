import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { formatDateTime, timeAgo } from "@/lib/format";
import { AdminHeader } from "@/components/admin-page";
import { ApprovalActions } from "@/components/admin-ui";
import { Badge, EmptyState, StatusPill } from "@/components/ui";

export const metadata = { title: "Approvals" };

function Diff({ current, proposed, changeType }: { current: unknown; proposed: Record<string, unknown>; changeType: string }) {
  if (changeType === "SPEC_CHANGE") {
    const changes = (proposed.changes as { field: string; previous: unknown; next: unknown; major: boolean; conflict: boolean }[]) ?? [];
    return (
      <table className="mt-3 w-full text-xs"><thead><tr className="text-left text-muted"><th className="py-1">Field</th><th>Current</th><th>Proposed</th><th /></tr></thead>
        <tbody>{changes.map((c) => <tr key={c.field} className="border-t border-line"><td className="py-1.5 font-semibold">{c.field}</td><td className="text-bad line-through">{JSON.stringify(c.previous) ?? "—"}</td><td className="text-good">{JSON.stringify(c.next)}</td><td>{c.major && <Badge tone="warn">major</Badge>} {c.conflict && <Badge tone="bad">conflicts with existing</Badge>}</td></tr>)}</tbody></table>
    );
  }
  const item = proposed.item as Record<string, unknown> | undefined;
  return (
    <div className="mt-3 grid gap-3 text-xs md:grid-cols-2">
      {current ? <div><p className="mb-1 font-semibold text-muted">Current</p><pre className="max-h-48 overflow-auto rounded-lg bg-elevated p-2">{JSON.stringify(current, null, 2)}</pre></div> : null}
      <div className={current ? "" : "md:col-span-2"}><p className="mb-1 font-semibold text-muted">Proposed{item ? " (source data)" : ""}</p><pre className="max-h-48 overflow-auto rounded-lg bg-elevated p-2">{JSON.stringify(item ?? Object.fromEntries(Object.entries(proposed).filter(([k]) => k !== "parsed")), null, 2)}</pre></div>
    </div>
  );
}

export default async function Approvals({ searchParams }: { searchParams: Promise<{ status?: string; type?: string; id?: string }> }) {
  const u = await requirePermission("data.view");
  const sp = await searchParams;
  const status = (sp.status ?? "PENDING") as "PENDING";
  const items = await prisma.verificationQueueItem.findMany({
    where: { status, ...(sp.type ? { changeType: sp.type as never } : {}), ...(sp.id ? { id: sp.id } : {}) },
    orderBy: status === "PENDING" ? [{ priority: "desc" }, { createdAt: "asc" }] : [{ reviewedAt: "desc" }],
    take: 50, include: { discoveryRecord: { include: { dataSource: { select: { name: true, type: true } } } } },
  });
  const needGenerations = items.some((i) => i.changeType === "NEW_LISTING");
  const gens = needGenerations ? await prisma.shoeGeneration.findMany({ where: { deletedAt: null }, select: { id: true, fullName: true }, orderBy: { fullName: "asc" } }) : [];
  const counts = await prisma.verificationQueueItem.groupBy({ by: ["changeType"], where: { status: "PENDING" }, _count: true });
  const canApprove = can(u.permissions, "data.approve"), canPublish = can(u.permissions, "content.publish");
  return (
    <div className="space-y-6">
      <AdminHeader title="Verification queue" subtitle="New models, generations and specification changes need approval; expert reviews, guides and assessments need editorial review. Rules are configurable in Settings." />
      <div className="flex flex-wrap gap-1.5 text-xs">
        {["PENDING", "APPROVED", "REJECTED", "SUPERSEDED"].map((s) => <Link key={s} href={`/admin/approvals?status=${s}`} className={`chip ${status === s ? "chip-on" : ""}`}>{s.toLowerCase()}</Link>)}
        <span className="mx-2 border-l border-line" />
        <Link href={`/admin/approvals?status=${status}`} className={`chip ${!sp.type ? "chip-on" : ""}`}>All types</Link>
        {counts.map((c) => <Link key={c.changeType} href={`/admin/approvals?status=${status}&type=${c.changeType}`} className={`chip ${sp.type === c.changeType ? "chip-on" : ""}`}>{c.changeType.replace(/_/g, " ").toLowerCase()} · {c._count}</Link>)}
      </div>
      {items.length ? (
        <div className="space-y-4">
          {items.map((q) => {
            const allowed = q.mode === "EDITORIAL" ? canPublish : canApprove;
            return (
              <article key={q.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5"><Badge tone="accent">{q.changeType.replace(/_/g, " ").toLowerCase()}</Badge><Badge tone={q.mode === "EDITORIAL" ? "dark" : "warn"}>{q.mode === "EDITORIAL" ? "editorial review" : "approval required"}</Badge>{q.priority > 1 && <Badge tone="bad">high priority</Badge>}{(q.conflicts as unknown[]).length > 0 && <Badge tone="bad">conflicts</Badge>}</div>
                    <h2 className="mt-2 font-semibold">{q.title}</h2>
                    <p className="mt-1 text-xs text-muted">Detected {timeAgo(q.createdAt)} · source: {q.discoveryRecord?.dataSource.name ?? "pipeline"}{q.sourceUrl && <> · <a href={q.sourceUrl} target="_blank" rel="noopener nofollow" className="link">source URL ↗</a></>}{q.entityType === "generation" && q.entityId && <> · <Link href={`/admin/products/${q.entityId}`} className="link">open draft</Link></>}</p>
                  </div>
                  {q.status === "PENDING" ? (allowed ? <ApprovalActions id={q.id} allowEdit={q.changeType === "NEW_LISTING"} generations={gens.map((g) => [g.id, g.fullName])} /> : <span className="text-xs text-muted">Requires {q.mode === "EDITORIAL" ? "content.publish" : "data.approve"}</span>) : <div className="text-right text-xs"><StatusPill status={q.status} /><p className="mt-1 text-muted">{formatDateTime(q.reviewedAt)}{q.reviewNote ? ` · ${q.reviewNote}` : ""}</p></div>}
                </div>
                <Diff current={q.currentData} proposed={q.proposedData as Record<string, unknown>} changeType={q.changeType} />
              </article>
            );
          })}
        </div>
      ) : <EmptyState icon="✓" title={status === "PENDING" ? "Nothing to review" : "No items"} body={status === "PENDING" ? "New discoveries that need approval will appear here." : undefined} />}
    </div>
  );
}
