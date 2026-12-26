import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { Pagination } from "@/components/ui";
export const metadata = { title: "Audit logs" };
export default async function AuditLogs({ searchParams }: { searchParams: Promise<{ action?: string; entity?: string; page?: string }> }) {
  await requirePermission("audit.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where = { ...(sp.action ? { action: { startsWith: sp.action } } : {}), ...(sp.entity ? { entityType: sp.entity } : {}) };
  const [logs, total, actions] = await Promise.all([
    prisma.auditLog.findMany({ where, include: { actor: { select: { email: true } } }, orderBy: { createdAt: "desc" }, skip: (page - 1) * 50, take: 50 }),
    prisma.auditLog.count({ where }),
    prisma.auditLog.groupBy({ by: ["entityType"], _count: true }),
  ]);
  return (
    <div className="space-y-6">
      <AdminHeader title="Audit logs" subtitle="Immutable record of administrative actions: approvals, edits, integration changes, job runs, role changes and uploads." />
      <form className="flex flex-wrap gap-2"><input name="action" defaultValue={sp.action} placeholder="Action prefix (e.g. queue.)" className="input w-56" aria-label="Action" /><select name="entity" defaultValue={sp.entity ?? ""} className="input w-auto" aria-label="Entity"><option value="">All entities</option>{actions.map((a) => <option key={a.entityType} value={a.entityType}>{a.entityType} ({a._count})</option>)}</select><button className="btn-ghost">Filter</button></form>
      <Panel title={`${total} entries`}><Table head={["When", "Actor", "Action", "Entity", "Before", "After"]} empty="No audit entries.">
        {logs.map((l) => <tr key={l.id}><td className="whitespace-nowrap text-xs">{formatDateTime(l.createdAt)}</td><td className="text-xs">{l.actor?.email ?? "system"}</td><td className="font-mono text-xs">{l.action}</td><td className="text-xs">{l.entityType}<br /><span className="font-mono text-[10px] text-muted">{l.entityId}</span></td><td className="max-w-[240px] truncate font-mono text-[10px] text-muted" title={JSON.stringify(l.before)}>{l.before ? JSON.stringify(l.before) : ""}</td><td className="max-w-[240px] truncate font-mono text-[10px]" title={JSON.stringify(l.after)}>{l.after ? JSON.stringify(l.after) : ""}</td></tr>)}
      </Table></Panel>
      <Pagination page={page} pages={Math.ceil(total / 50)} hrefFor={(p) => `?page=${p}${sp.action ? `&action=${sp.action}` : ""}${sp.entity ? `&entity=${sp.entity}` : ""}`} />
    </div>
  );
}
