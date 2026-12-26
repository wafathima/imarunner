import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { ActionButton } from "@/components/admin-ui";
import { Badge, StatusPill } from "@/components/ui";

export default async function JobDetail({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("data.view");
  const job = await prisma.syncJob.findUnique({ where: { id: (await params).id }, include: { dataSource: true, logs: { orderBy: { createdAt: "asc" }, take: 1000 } } });
  if (!job) notFound();
  const dur = job.startedAt && job.completedAt ? `${((job.completedAt.getTime() - job.startedAt.getTime()) / 1000).toFixed(1)} s` : "—";
  return (
    <div className="space-y-6">
      <AdminHeader title={`${job.jobType.replace(/_/g, " ").toLowerCase()} run`} subtitle={<><Link href="/admin/jobs" className="link">← All jobs</Link> · {job.dataSource?.name ?? "global job"} · {job.trigger.toLowerCase()} · attempt {job.attempt}{job.retryOfId && <> · retry of <Link className="link" href={`/admin/jobs/${job.retryOfId}`}>{job.retryOfId.slice(-6)}</Link></>}</>} actions={<><StatusPill status={job.status} />{(job.status === "FAILED" || job.status === "PARTIAL") && <ActionButton url={`/api/admin/sync-jobs/${job.id}/retry`} label="Retry" done="Queued" />}</>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-6">{[["Started", formatDateTime(job.startedAt)], ["Completed", formatDateTime(job.completedAt)], ["Duration", dur], ["Processed", job.recordsProcessed], ["Created / updated", `${job.recordsCreated} / ${job.recordsUpdated}`], ["Errors", job.errorCount]].map(([l, v]) => <div key={String(l)} className="card p-3"><p className="text-xs text-muted">{l}</p><p className="font-semibold">{v}</p></div>)}</div>
      {job.errorMessage && <p className="rounded-xl bg-bad/10 px-4 py-3 text-sm text-bad">{job.errorMessage}</p>}
      <Panel title={`Logs (${job.logs.length})`}>
        <Table head={["Time", "Level", "Message", "Context"]} empty="No log lines.">
          {job.logs.map((l) => <tr key={l.id}><td className="whitespace-nowrap font-mono text-[11px]">{l.createdAt.toISOString().slice(11, 23)}</td><td><Badge tone={l.level === "ERROR" ? "bad" : l.level === "WARN" ? "warn" : "neutral"}>{l.level}</Badge></td><td className="text-xs">{l.message}</td><td className="max-w-[360px] truncate font-mono text-[11px] text-muted" title={JSON.stringify(l.context)}>{l.context ? JSON.stringify(l.context) : ""}</td></tr>)}
        </Table>
      </Panel>
    </div>
  );
}
