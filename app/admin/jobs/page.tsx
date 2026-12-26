import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { workerHeartbeat, getQueue } from "@/lib/jobs/queue";
import { formatDateTime, timeAgo } from "@/lib/format";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { ActionButton } from "@/components/admin-ui";
import { ScheduleEditor } from "@/components/schedule-row";
import { Pagination, Stat, StatusPill } from "@/components/ui";

export const metadata = { title: "Jobs & sync" };

async function queueCounts() {
  try { const q = getQueue(); return q ? await q.getJobCounts("waiting", "active", "delayed", "failed", "completed") : null; } catch { return null; }
}

export default async function Jobs({ searchParams }: { searchParams: Promise<{ status?: string; type?: string; source?: string; page?: string }> }) {
  const u = await requirePermission("data.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where = { ...(sp.status ? { status: sp.status as never } : {}), ...(sp.type ? { jobType: sp.type as never } : {}), ...(sp.source ? { dataSourceId: sp.source } : {}) };
  const [schedules, runs, total, hb, qc, stats] = await Promise.all([
    prisma.jobSchedule.findMany({ orderBy: { jobType: "asc" } }),
    prisma.syncJob.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * 40, take: 40, include: { dataSource: { select: { name: true } } } }),
    prisma.syncJob.count({ where }),
    workerHeartbeat(),
    queueCounts(),
    prisma.syncJob.groupBy({ by: ["status"], where: { createdAt: { gte: new Date(Date.now() - 86400_000) } }, _count: true }),
  ]);
  const last = await prisma.syncJob.groupBy({ by: ["jobType"], _max: { createdAt: true } });
  const canRun = can(u.permissions, "jobs.run"), canEdit = can(u.permissions, "settings.manage");
  const qs = (o: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ ...sp, ...o }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <div className="space-y-6">
      <AdminHeader title="Background jobs & synchronisation" subtitle="BullMQ on Redis with exponential-backoff retries. Every execution writes a sync_jobs row with logs; final failures raise admin alerts (dashboard + email)." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
        <Stat label="Worker" value={hb.alive ? "Running" : "Offline"} tone={hb.alive ? "good" : "bad"} hint={hb.at ? `${hb.host} · ${timeAgo(hb.at)}` : "run `npm run worker`"} />
        <Stat label="Queue: waiting" value={qc?.waiting ?? "n/a"} hint={qc ? undefined : "Redis unavailable"} />
        <Stat label="Queue: active" value={qc?.active ?? "n/a"} />
        <Stat label="Queue: delayed (retry)" value={qc?.delayed ?? "n/a"} />
        <Stat label="Succeeded (24 h)" value={stats.filter((s) => s.status === "SUCCEEDED" || s.status === "PARTIAL").reduce((a, s) => a + s._count, 0)} tone="good" />
        <Stat label="Failed (24 h)" value={stats.find((s) => s.status === "FAILED")?._count ?? 0} tone={stats.find((s) => s.status === "FAILED") ? "bad" : undefined} href="?status=FAILED" />
      </div>
      <Panel title="Schedules" actions={<span className="text-xs text-muted">Timezone: {process.env.JOB_TIMEZONE || "Asia/Kolkata"}</span>}>
        <Table head={["Job", "Description", "Schedule (cron) · retries", "Last run", ""]}>
          {schedules.map((s) => (
            <tr key={s.id}>
              <td className="whitespace-nowrap text-xs font-semibold">{s.jobType.replace(/_/g, " ").toLowerCase()}</td>
              <td className="text-xs text-muted">{s.description}</td>
              <td><ScheduleEditor s={{ jobType: s.jobType, cron: s.cron, enabled: s.enabled, maxAttempts: s.maxAttempts, backoffMs: s.backoffMs }} canEdit={canEdit} /></td>
              <td className="whitespace-nowrap text-xs">{timeAgo(last.find((l) => l.jobType === s.jobType)?._max.createdAt ?? null)}</td>
              <td>{canRun && <ActionButton url="/api/admin/jobs/run" body={{ jobType: s.jobType }} label="Run now" done="Queued" />}</td>
            </tr>
          ))}
        </Table>
      </Panel>
      <div className="flex flex-wrap gap-1.5 text-xs">{["", "SUCCEEDED", "PARTIAL", "FAILED", "RUNNING", "SKIPPED_NOT_CONNECTED"].map((s) => <Link key={s} href={qs({ status: s || undefined, page: undefined })} className={`chip ${(sp.status ?? "") === s ? "chip-on" : ""}`}>{s ? s.replace(/_/g, " ").toLowerCase() : "all"}</Link>)}</div>
      <Panel title={`Sync history (${total})`}>
        <Table head={["Job", "Source", "Trigger", "Attempt", "Start", "Completed", "Processed", "Created", "Updated", "Errors", "Status", ""]} empty="No runs recorded.">
          {runs.map((r) => (
            <tr key={r.id}>
              <td className="text-xs"><Link href={`/admin/jobs/${r.id}`} className="font-medium hover:text-accent">{r.jobType.replace(/_/g, " ").toLowerCase()}</Link></td>
              <td className="max-w-[160px] truncate text-xs text-muted">{r.dataSource?.name ?? "—"}</td>
              <td className="text-xs">{r.trigger.toLowerCase()}</td><td className="text-xs">{r.attempt}</td>
              <td className="whitespace-nowrap text-xs">{formatDateTime(r.startedAt)}</td><td className="whitespace-nowrap text-xs">{formatDateTime(r.completedAt)}</td>
              <td className="text-xs">{r.recordsProcessed}</td><td className="text-xs">{r.recordsCreated}</td><td className="text-xs">{r.recordsUpdated}</td><td className="text-xs">{r.errorCount}</td>
              <td><StatusPill status={r.status} /></td>
              <td>{canRun && (r.status === "FAILED" || r.status === "PARTIAL") && <ActionButton url={`/api/admin/sync-jobs/${r.id}/retry`} label="Retry" done="Retry queued" />}</td>
            </tr>
          ))}
        </Table>
      </Panel>
      <Pagination page={page} pages={Math.ceil(total / 40)} hrefFor={(p) => qs({ page: String(p) })} />
    </div>
  );
}
