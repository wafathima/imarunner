import { Queue } from "bullmq";
import type { JobType } from "@prisma/client";
import { prisma } from "../db";
import { getRedis } from "../redis";

export const QUEUE_NAME = "runspec-jobs";
const g = globalThis as unknown as { rsQueue?: Queue };

export function getQueue(): Queue | null {
  const connection = getRedis();
  if (!connection) return null;
  if (!g.rsQueue) g.rsQueue = new Queue(QUEUE_NAME, { connection, defaultJobOptions: { removeOnComplete: 500, removeOnFail: 1000 } });
  return g.rsQueue;
}

export interface JobPayload {
  dataSourceId?: string;
  trigger: "SCHEDULED" | "MANUAL" | "RETRY";
  retryOfId?: string;
  requestedBy?: string;
}

/** Default schedules (Module 21-B). Admins can edit them in /admin/jobs. */
export const DEFAULT_SCHEDULES: Record<JobType, { cron: string; description: string; maxAttempts: number }> = {
  PRODUCT_DISCOVERY: { cron: "15 2 * * *", description: "New product discovery — daily", maxAttempts: 3 },
  BRAND_MONITOR: { cron: "45 3 * * *", description: "Brand catalogue & press monitoring — daily", maxAttempts: 3 },
  PRICE_SYNC: { cron: "0 */5 * * *", description: "Retailer price synchronisation — every 5 hours", maxAttempts: 4 },
  STOCK_SYNC: { cron: "30 */5 * * *", description: "Stock synchronisation — every 5 hours", maxAttempts: 4 },
  LINK_VERIFICATION: { cron: "0 4 * * 0", description: "Product link verification — weekly (Sunday)", maxAttempts: 2 },
  REVIEW_SYNC: { cron: "30 5 * * *", description: "Review synchronisation & aggregate refresh — daily", maxAttempts: 2 },
  INTEGRATION_HEALTH: { cron: "0 6 * * *", description: "Integration health checks — daily", maxAttempts: 2 },
  PRICE_ALERTS: { cron: "10 * * * *", description: "Evaluate user price alerts — hourly", maxAttempts: 2 },
  SCHEDULED_PUBLISH: { cron: "*/5 * * * *", description: "Publish scheduled articles — every 5 minutes", maxAttempts: 2 },
  EMAIL_DISPATCH: { cron: "*/2 * * * *", description: "Send queued emails — every 2 minutes", maxAttempts: 1 },
  INSTAGRAM_SYNC: { cron: "*/30 * * * *", description: "Mirror posts from the brand Instagram account — every 30 minutes", maxAttempts: 2 },
  STALE_DATA_SCAN: { cron: "20 1 * * *", description: "Stale price & data health scan — daily", maxAttempts: 2 },
};

export async function ensureSchedules() {
  for (const [jobType, d] of Object.entries(DEFAULT_SCHEDULES) as [JobType, (typeof DEFAULT_SCHEDULES)[JobType]][]) {
    await prisma.jobSchedule.upsert({ where: { jobType }, create: { jobType, cron: d.cron, description: d.description, maxAttempts: d.maxAttempts }, update: {} });
  }
}

/** Mirror the job_schedules table into BullMQ job schedulers. */
export async function syncSchedulers() {
  const q = getQueue();
  if (!q) throw new Error("Redis is not configured (REDIS_URL)");
  const schedules = await prisma.jobSchedule.findMany();
  for (const s of schedules) {
    if (s.enabled) {
      await q.upsertJobScheduler(`sched:${s.jobType}`, { pattern: s.cron, tz: process.env.JOB_TIMEZONE || "Asia/Kolkata" }, {
        name: s.jobType,
        data: { trigger: "SCHEDULED" } satisfies JobPayload,
        opts: { attempts: s.maxAttempts, backoff: { type: "exponential", delay: s.backoffMs } },
      });
    } else await q.removeJobScheduler(`sched:${s.jobType}`);
  }
  return schedules.length;
}

export async function enqueueJob(jobType: JobType, payload: JobPayload) {
  const q = getQueue();
  if (!q) throw new Error("Background queue unavailable: REDIS_URL not configured");
  const s = await prisma.jobSchedule.findUnique({ where: { jobType } });
  return q.add(jobType, payload, { attempts: s?.maxAttempts ?? 3, backoff: { type: "exponential", delay: s?.backoffMs ?? 60000 } });
}

export async function workerHeartbeat(): Promise<{ alive: boolean; at: string | null; host: string | null }> {
  const r = getRedis();
  if (!r) return { alive: false, at: null, host: null };
  try {
    const v = await r.get("runspec:worker:heartbeat");
    if (!v) return { alive: false, at: null, host: null };
    const { at, host } = JSON.parse(v);
    return { alive: Date.now() - new Date(at).getTime() < 90_000, at, host };
  } catch {
    return { alive: false, at: null, host: null };
  }
}
