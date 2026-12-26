import { NextResponse } from "next/server";
import { JobType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { safeEqual } from "@/lib/crypto";
import { getRedis } from "@/lib/redis";
import { runJob } from "@/lib/jobs/runner";

/**
 * Serverless job runner for hosts without a long-running worker (e.g. Vercel Cron).
 * GET /api/cron/PRICE_SYNC with `Authorization: Bearer $CRON_SECRET` (Vercel sends this automatically).
 * Respects the enabled flag admins set in /admin/jobs.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: Request, ctx: { params: Promise<{ job: string }> }) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization") ?? "";
  if (!secret || !safeEqual(auth, `Bearer ${secret}`)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { job } = await ctx.params;
  if (!Object.hasOwn(JobType, job)) return NextResponse.json({ error: "Unknown job" }, { status: 404 });
  const jobType = job as JobType;

  const schedule = await prisma.jobSchedule.findUnique({ where: { jobType } });
  if (schedule && !schedule.enabled) return NextResponse.json({ skipped: true, reason: "disabled in admin" });

  await getRedis()?.set("runspec:worker:heartbeat", JSON.stringify({ at: new Date().toISOString(), host: "vercel-cron" }), "EX", 26 * 3600).catch(() => undefined);
  const result = await runJob(jobType, { trigger: "SCHEDULED", attempt: 1, maxAttempts: 1 });
  return NextResponse.json(result, { status: result.status === "FAILED" ? 500 : 200 });
}
