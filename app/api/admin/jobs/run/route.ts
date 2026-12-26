import { z } from "zod";
import { JobType } from "@prisma/client";
import { authorize, handler, ok, parseBody } from "@/lib/api";
import { audit } from "@/lib/audit";
import { enqueueJob } from "@/lib/jobs/queue";
import { runJob } from "@/lib/jobs/runner";

/** POST /api/admin/jobs/run { jobType, dataSourceId?, inline? } */
export const POST = handler(async (req: Request) => {
  const u = await authorize("jobs.run");
  const b = await parseBody(req, z.object({ jobType: z.nativeEnum(JobType), dataSourceId: z.string().optional(), inline: z.boolean().optional() }));
  const payload = { trigger: "MANUAL" as const, dataSourceId: b.dataSourceId, requestedBy: u.id };
  await audit(u.id, "job.run", "job", b.jobType, undefined, { dataSourceId: b.dataSourceId });
  if (!b.inline) {
    try { const q = await enqueueJob(b.jobType, payload); return ok({ queued: true, queueJobId: q.id }); } catch { /* fall through to inline */ }
  }
  return ok({ queued: false, ranInline: true, ...(await runJob(b.jobType, payload)) });
});
