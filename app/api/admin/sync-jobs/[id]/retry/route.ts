import { ApiError, authorize, handler, ok } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { enqueueJob } from "@/lib/jobs/queue";
import { runJob } from "@/lib/jobs/runner";

/** POST /api/admin/sync-jobs/:id/retry — safe retry: re-runs the same job type for the same source. */
export const POST = handler(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("jobs.run");
  const { id } = await params;
  const job = await prisma.syncJob.findUnique({ where: { id } });
  if (!job) throw new ApiError(404, "not_found", "Job not found");
  if (job.status === "RUNNING") throw new ApiError(409, "running", "Job is still running");
  const payload = { trigger: "RETRY" as const, retryOfId: job.id, dataSourceId: job.dataSourceId ?? undefined, requestedBy: u.id };
  await audit(u.id, "job.retry", "sync_job", job.id);
  try {
    const q = await enqueueJob(job.jobType, payload);
    return ok({ queued: true, queueJobId: q.id });
  } catch {
    // Queue unavailable (no Redis): run inline so the retry still happens and is recorded.
    const r = await runJob(job.jobType, payload);
    return ok({ queued: false, ranInline: true, ...r });
  }
});
