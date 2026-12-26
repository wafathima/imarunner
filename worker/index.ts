/**
 * Background worker: `npm run worker`. Consumes the BullMQ queue, mirrors job_schedules
 * into repeatable schedulers and publishes a heartbeat the admin dashboard reads.
 */
import os from "os";
import { Worker, type Job } from "bullmq";
import type { JobType } from "@prisma/client";
import { prisma } from "../lib/db";
import { getRedis } from "../lib/redis";
import { QUEUE_NAME, ensureSchedules, syncSchedulers, type JobPayload } from "../lib/jobs/queue";
import { runJob } from "../lib/jobs/runner";

async function main() {
  const connection = getRedis();
  if (!connection) throw new Error("REDIS_URL is required for the worker");
  await ensureSchedules();
  const n = await syncSchedulers();
  console.log(`[worker] ${n} schedules registered`);

  const worker = new Worker(
    QUEUE_NAME,
    async (job: Job<JobPayload>) => {
      const result = await runJob(job.name as JobType, { ...job.data, attempt: job.attemptsMade + 1, maxAttempts: job.opts.attempts ?? 1, queueJobId: job.id });
      console.log(`[worker] ${job.name} → ${result.status}`);
      // Throwing makes BullMQ retry with exponential backoff (per-source failures are retried as a unit).
      if (result.status === "FAILED") throw new Error(`${job.name} failed`);
      return result;
    },
    { connection, concurrency: Number(process.env.WORKER_CONCURRENCY || 2) }
  );
  worker.on("failed", (job, err) => console.error(`[worker] ${job?.name} attempt ${job?.attemptsMade} failed: ${err.message}`));

  const beat = () => connection.set("runspec:worker:heartbeat", JSON.stringify({ at: new Date().toISOString(), host: os.hostname() }), "EX", 120).catch(() => undefined);
  await beat();
  const hb = setInterval(beat, 30_000);
  // pick up schedule edits from the admin UI
  const resync = setInterval(() => syncSchedulers().catch((e) => console.error("[worker] resync", e.message)), 60_000);

  const shutdown = async () => {
    clearInterval(hb); clearInterval(resync);
    await worker.close();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((e) => { console.error(e); process.exit(1); });
