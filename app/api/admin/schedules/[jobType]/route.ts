import { z } from "zod";
import { ApiError, authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { syncSchedulers } from "@/lib/jobs/queue";

const CRON = /^(\S+\s+){4}\S+$/;
export const PUT = handler(async (req: Request, { params }: { params: Promise<{ jobType: string }> }) => {
  const u = await authorize("settings.manage");
  const { jobType } = await params;
  const b = await parseBody(req, z.object({ cron: z.string().regex(CRON, "Use a 5-field cron expression"), enabled: z.boolean(), maxAttempts: z.number().int().min(1).max(10), backoffMs: z.number().int().min(1000).max(3600_000) }));
  const before = await prisma.jobSchedule.findUnique({ where: { jobType: jobType as never } });
  if (!before) throw new ApiError(404, "not_found", "Unknown job type");
  const after = await prisma.jobSchedule.update({ where: { jobType: jobType as never }, data: b });
  await audit(u.id, "schedule.update", "job_schedule", jobType, before, after);
  try { await syncSchedulers(); } catch { /* worker re-syncs every minute */ }
  return ok(after);
});
