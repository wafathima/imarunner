/**
 * Job execution. Every execution is recorded in sync_jobs with logs in sync_logs —
 * dashboard metrics read these rows, never hard-coded numbers.
 */
import { syncInstagram } from "../instagram";
import type { DataSource, JobStatus, JobType, Prisma, Retailer } from "@prisma/client";
import { prisma } from "../db";
import { notifyAdmins } from "../notify";
import { dispatchOutbox } from "../email";
import { getConnector, integrationStatus, isRunnable } from "../connectors";
import { makeFetch } from "../connectors/http";
import { ConnectorError, type ConnectorContext } from "../connectors/types";
import { emptyStats, markMissingListings, processItems, type PipelineContext, type PipelineMode } from "../ingestion/pipeline";
import { recomputeGenerationPricing, recomputeReviewStats } from "../ingestion/catalogue";
import { evaluateAlertsForGeneration } from "../ingestion/alerts";
import type { JobPayload } from "./queue";

type Src = DataSource & { retailer: Retailer | null };

export interface RunOptions extends JobPayload {
  attempt?: number;
  maxAttempts?: number;
  queueJobId?: string;
}

export interface RunResult {
  syncJobIds: string[];
  status: JobStatus;
  failed: number;
}

async function startRow(jobType: JobType, o: RunOptions, dataSourceId: string | null) {
  return prisma.syncJob.create({
    data: { jobType, dataSourceId, trigger: o.trigger, status: "RUNNING", attempt: o.attempt ?? 1, queueJobId: o.queueJobId, retryOfId: o.retryOfId, startedAt: new Date() },
  });
}

function logger(syncJobId: string) {
  return async (level: "DEBUG" | "INFO" | "WARN" | "ERROR", message: string, context?: Record<string, unknown>) => {
    await prisma.syncLog.create({ data: { syncJobId, level, message: message.slice(0, 2000), context: (context ?? undefined) as Prisma.InputJsonValue | undefined } });
  };
}

async function finish(id: string, status: JobStatus, s: Partial<ReturnType<typeof emptyStats>>, errorMessage?: string) {
  return prisma.syncJob.update({
    where: { id },
    data: {
      status, completedAt: new Date(), errorMessage: errorMessage?.slice(0, 2000) ?? null,
      recordsProcessed: s.processed ?? 0, recordsCreated: s.created ?? 0, recordsUpdated: s.updated ?? 0, errorCount: (s.errors ?? 0) + (status === "FAILED" ? 1 : 0),
    },
  });
}

const SOURCE_JOBS: Partial<Record<JobType, (s: Src) => boolean>> = {
  PRODUCT_DISCOVERY: (s) => getConnector(s).capabilities.discovery && s.type !== "BRAND_CATALOG",
  BRAND_MONITOR: (s) => s.type === "BRAND_CATALOG" || s.type === "PRESS_RSS",
  PRICE_SYNC: (s) => !!s.retailerId && getConnector(s).capabilities.offers,
  STOCK_SYNC: (s) => !!s.retailerId && getConnector(s).capabilities.offers,
  INTEGRATION_HEALTH: (s) => s.connector !== "MANUAL",
};

/** Run one job type now. Source-based jobs fan out into one sync_jobs row per source. */
export async function runJob(jobType: JobType, o: RunOptions): Promise<RunResult> {
  const filter = SOURCE_JOBS[jobType];
  if (filter) {
    const sources = (await prisma.dataSource.findMany({ where: o.dataSourceId ? { id: o.dataSourceId } : {}, include: { retailer: true } })).filter(filter);
    const ids: string[] = [];
    let failed = 0, succeeded = 0;
    if (!sources.length) {
      const row = await startRow(jobType, o, null);
      await logger(row.id)("WARN", "No data sources are configured for this job type.");
      await finish(row.id, "SKIPPED_NOT_CONNECTED", {}, "No data sources configured");
      return { syncJobIds: [row.id], status: "SKIPPED_NOT_CONNECTED", failed: 0 };
    }
    for (const src of sources) {
      const row = await startRow(jobType, o, src.id);
      ids.push(row.id);
      const r = await runSourceJob(jobType, src, row.id, o);
      if (r === "FAILED") failed++;
      if (r === "SUCCEEDED" || r === "PARTIAL") succeeded++;
    }
    const status: JobStatus = failed && succeeded ? "PARTIAL" : failed ? "FAILED" : succeeded ? "SUCCEEDED" : "SKIPPED_NOT_CONNECTED";
    return { syncJobIds: ids, status, failed };
  }
  const row = await startRow(jobType, o, null);
  const log = logger(row.id);
  try {
    const { notConnected, ...stats } = await runGlobalJob(jobType, log);
    const status: JobStatus = notConnected ? "SKIPPED_NOT_CONNECTED" : stats.errors ? "PARTIAL" : "SUCCEEDED";
    await finish(row.id, status, stats, notConnected ? "Not connected" : undefined);
    return { syncJobIds: [row.id], status, failed: 0 };
  } catch (e) {
    await log("ERROR", (e as Error).message);
    await finish(row.id, "FAILED", {}, (e as Error).message);
    await maybeAlertFailure(jobType, null, (e as Error).message, o);
    return { syncJobIds: [row.id], status: "FAILED", failed: 1 };
  }
}

async function maybeAlertFailure(jobType: JobType, src: Src | null, message: string, o: RunOptions) {
  const final = (o.attempt ?? 1) >= (o.maxAttempts ?? 1);
  if (!final) return;
  await notifyAdmins("admin.sync_failed", `Scheduled sync failed: ${jobType}${src ? ` — ${src.name}` : ""}`, message, { link: "/admin/jobs", severity: "critical", dedupeKey: `${jobType}:${src?.id ?? "global"}:${new Date().toISOString().slice(0, 13)}` });
}

async function runSourceJob(jobType: JobType, src: Src, syncJobId: string, o: RunOptions): Promise<JobStatus> {
  const log = logger(syncJobId);
  const status = integrationStatus(src);
  if (!isRunnable(src)) {
    await log("INFO", `Skipped — integration ${status.label}: ${status.detail}`);
    await finish(syncJobId, "SKIPPED_NOT_CONNECTED", {}, `${status.label}: ${status.detail}`);
    return "SKIPPED_NOT_CONNECTED";
  }
  const connector = getConnector(src);
  const cctx: ConnectorContext = { source: src, log, fetch: makeFetch(src) };
  const stats = emptyStats();
  await prisma.dataSource.update({ where: { id: src.id }, data: { lastAttemptAt: new Date() } });
  try {
    if (jobType === "INTEGRATION_HEALTH") {
      const r = await connector.healthCheck(cctx);
      await log("INFO", r.message);
      stats.processed = 1;
    } else if (jobType === "PRODUCT_DISCOVERY" || jobType === "BRAND_MONITOR") {
      const items = await connector.discover!(cctx);
      await log("INFO", `Fetched ${items.length} items from ${src.name}`);
      const pctx: PipelineContext = { source: src, syncJobId, mode: "discovery", log, stats };
      await processItems(pctx, items);
      // Look up catalogue shoes that still have no photo, a rotating batch per run. Matches go through the same
      // identity matching / approval pipeline, so an image is only shown once its listing is verified.
      if (jobType === "PRODUCT_DISCOVERY" && connector.searchProducts) {
        const batch = await shoesMissingImages(Number((src.config as { imageSearchBatch?: number } | null)?.imageSearchBatch ?? 20));
        if (batch.length) {
          const found = await connector.searchProducts(cctx, batch.map((g) => `${g.fullName} running shoes`));
          await log("INFO", `Image search: ${batch.length} shoes without a photo → ${found.length} candidate listings`);
          await processItems(pctx, found);
        }
      }
    } else if (jobType === "PRICE_SYNC" || jobType === "STOCK_SYNC") {
      const listings = await prisma.retailerListing.findMany({ where: { retailerId: src.retailerId!, status: { in: ["ACTIVE", "UNAVAILABLE", "PENDING_MATCH"] } }, select: { externalId: true, url: true } });
      if (!listings.length) await log("INFO", "No listings to refresh for this retailer yet — run discovery first.");
      else {
        const items = await connector.fetchOffers!(cctx, listings);
        const mode: PipelineMode = jobType === "STOCK_SYNC" ? "stock" : "offers";
        const pctx: PipelineContext = { source: src, syncJobId, mode, log, stats };
        await processItems(pctx, items);
        if (src.type === "RETAILER_API") await markMissingListings(pctx, listings.map((l) => l.externalId), new Set(items.map((i) => i.externalId)));
        await log("INFO", `Refreshed ${items.length}/${listings.length} listings`);
      }
    }
    const final: JobStatus = stats.errors ? "PARTIAL" : "SUCCEEDED";
    await prisma.dataSource.update({ where: { id: src.id }, data: { lastSuccessAt: new Date(), ...(final === "SUCCEEDED" ? {} : {}) } });
    await log("INFO", "Completed", { ...stats });
    await finish(syncJobId, final, stats);
    return final;
  } catch (e) {
    const msg = (e as Error).message;
    await log("ERROR", msg, { retryable: e instanceof ConnectorError ? e.retryable : undefined });
    await prisma.dataSource.update({ where: { id: src.id }, data: { lastError: msg.slice(0, 1000), lastErrorAt: new Date() } });
    await finish(syncJobId, "FAILED", stats, msg);
    await maybeAlertFailure(jobType, src, msg, o);
    return "FAILED";
  }
}

/** Published shoes with no licensed photo and no verified retailer image — rotated daily so every shoe gets searched. */
export async function shoesMissingImages(take: number) {
  const where = { publishStatus: "PUBLISHED" as const, images: { none: {} }, listings: { none: { status: "ACTIVE" as const, verified: true, imageUrl: { not: null } } } };
  const total = await prisma.shoeGeneration.count({ where });
  if (!total || take <= 0) return [];
  take = Math.min(take, total);
  const day = Math.floor(Date.now() / 86_400_000);
  const skip = (day * take) % total;
  const rows = await prisma.shoeGeneration.findMany({ where, orderBy: { id: "asc" }, skip, take, select: { id: true, fullName: true } });
  return rows.length < take && skip > 0 ? [...rows, ...(await prisma.shoeGeneration.findMany({ where, orderBy: { id: "asc" }, take: take - rows.length, select: { id: true, fullName: true } }))] : rows;
}

async function runGlobalJob(jobType: JobType, log: ReturnType<typeof logger>) {
  const stats: ReturnType<typeof emptyStats> & { notConnected?: boolean } = emptyStats();
  switch (jobType) {
    case "LINK_VERIFICATION": {
      const listings = await prisma.retailerListing.findMany({ where: { status: { in: ["ACTIVE", "BROKEN_LINK"] } }, include: { retailer: true } });
      const fetcher = makeFetch({ key: "link-checker", rateLimitPerMinute: 30 }, { maxRetries: 1, timeoutMs: 15000 });
      for (const l of listings) {
        stats.processed++;
        let code: number | null = null;
        try {
          let res = await fetcher(l.url, { method: "HEAD", redirect: "follow" });
          if (res.status === 405) res = await fetcher(l.url, { method: "GET", redirect: "follow" });
          code = res.status;
        } catch (e) {
          code = (e as ConnectorError).status ?? null;
        }
        // Only 404/410 count as broken. 401/403/429/5xx/timeouts are inconclusive — never bypassed.
        const broken = code === 404 || code === 410;
        const okNow = code !== null && code >= 200 && code < 400;
        await prisma.retailerListing.update({ where: { id: l.id }, data: { lastLinkCheckAt: new Date(), linkCheckStatus: code, ...(broken ? { status: "BROKEN_LINK" } : okNow && l.status === "BROKEN_LINK" ? { status: "ACTIVE" } : {}) } });
        if (broken && l.status !== "BROKEN_LINK") { stats.updated++; await log("WARN", `Broken link (${code}) ${l.retailer.name}: ${l.url}`, { listingId: l.id }); if (l.generationId) await recomputeGenerationPricing(l.generationId); }
        if (!broken && !okNow) await log("DEBUG", `Inconclusive link check (${code ?? "network"}) ${l.url}`);
      }
      break;
    }
    case "REVIEW_SYNC": {
      await log("INFO", "No connected external review source. Refreshing aggregates from I’m a Runner user reviews only.");
      const gens = await prisma.review.groupBy({ by: ["generationId"] });
      for (const g of gens) { await recomputeReviewStats(g.generationId); stats.processed++; stats.updated++; }
      break;
    }
    case "PRICE_ALERTS": {
      stats.updated = await evaluateAlertsForGeneration();
      stats.processed = await prisma.priceAlert.count({ where: { status: "ACTIVE" } });
      break;
    }
    case "SCHEDULED_PUBLISH": {
      const due = await prisma.article.findMany({ where: { status: "SCHEDULED", publishAt: { lte: new Date() }, deletedAt: null } });
      for (const a of due) { await prisma.article.update({ where: { id: a.id }, data: { status: "PUBLISHED", publishedAt: a.publishAt } }); stats.updated++; await log("INFO", `Published "${a.title}"`); }
      stats.processed = due.length;
      break;
    }
    case "EMAIL_DISPATCH": {
      const r = await dispatchOutbox();
      stats.processed = r.processed; stats.updated = r.sent; stats.errors = r.failed;
      if (r.skipped) await log("INFO", `${r.skipped} emails held: SMTP not configured`);
      break;
    }
    case "STALE_DATA_SCAN": {
      const gens = await prisma.shoeGeneration.findMany({ where: { OR: [{ lowestPrice: { not: null } }, { listings: { some: {} } }] }, select: { id: true, lowestPrice: true } });
      for (const g of gens) {
        stats.processed++;
        const best = await recomputeGenerationPricing(g.id);
        if (g.lowestPrice && !best) { stats.updated++; await log("INFO", `Cleared stale price for generation ${g.id}`); }
      }
      // Popularity = 30-day views + 3×comparisons + 5×wishlist adds + 5×affiliate clicks (real activity only).
      const n = await prisma.$executeRaw`
        UPDATE shoe_generations g SET "popularityScore" = COALESCE(v.n,0) + 3*COALESCE(c.n,0) + 5*COALESCE(w.n,0) + 5*COALESCE(a.n,0)
        FROM shoe_generations g2
        LEFT JOIN (SELECT "entityId" id, count(*) n FROM analytics_events WHERE type='shoe_view' AND "createdAt" > now() - interval '30 days' GROUP BY 1) v ON v.id = g2.id
        LEFT JOIN (SELECT ci."generationId" id, count(*) n FROM comparison_items ci JOIN comparisons c ON c.id = ci."comparisonId" WHERE c."createdAt" > now() - interval '30 days' GROUP BY 1) c ON c.id = g2.id
        LEFT JOIN (SELECT "generationId" id, count(*) n FROM wishlist_items WHERE "createdAt" > now() - interval '30 days' GROUP BY 1) w ON w.id = g2.id
        LEFT JOIN (SELECT "generationId" id, count(*) n FROM affiliate_clicks WHERE "createdAt" > now() - interval '30 days' GROUP BY 1) a ON a.id = g2.id
        WHERE g.id = g2.id`;
      await log("INFO", `Recomputed popularity for ${n} generations`);
      // Retention: drop empty housekeeping runs (> 7 days) and analytics events (> 13 months).
      const purgedJobs = await prisma.syncJob.deleteMany({ where: { jobType: { in: ["EMAIL_DISPATCH", "SCHEDULED_PUBLISH", "PRICE_ALERTS"] }, status: "SUCCEEDED", recordsProcessed: 0, createdAt: { lt: new Date(Date.now() - 7 * 86400_000) } } });
      const purgedEvents = await prisma.analyticsEvent.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 395 * 86400_000) } } });
      const purgedEmails = await prisma.emailOutbox.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 90 * 86400_000) } } });
      const purgedSessions = await prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
      await log("INFO", "Retention purge", { jobs: purgedJobs.count, events: purgedEvents.count, emails: purgedEmails.count, sessions: purgedSessions.count });
      break;
    }
    case "INSTAGRAM_SYNC": {
      const r = await syncInstagram({}, (level, msg) => log(level, msg));
      if (!r.configured) { await log("INFO", "Instagram not connected: INSTAGRAM_ACCESS_TOKEN is not set"); stats.notConnected = true; break; }
      stats.processed = r.processed; stats.created = r.created; stats.updated = r.updated + r.removed; stats.errors = r.errors;
      break;
    }
    default:
      throw new Error(`Unhandled job type ${jobType}`);
  }
  return stats;
}

/** Process a manual import (CSV/JSON uploaded in /admin/discovery) through the same pipeline. */
export async function runManualImport(items: Parameters<typeof processItems>[1], requestedBy: string, retailerId: string | null) {
  const key = retailerId ? `manual-import-${retailerId}` : "manual-import";
  const retailer = retailerId ? await prisma.retailer.findUniqueOrThrow({ where: { id: retailerId } }) : null;
  const src = await prisma.dataSource.upsert({
    where: { key },
    create: { key, name: retailer ? `Manual import — ${retailer.name}` : "Manual editorial import", type: "MANUAL", connector: "MANUAL", authMethod: "manual", retailerId, isApproved: true },
    update: {},
    include: { retailer: true },
  });
  const row = await startRow("PRODUCT_DISCOVERY", { trigger: "MANUAL", requestedBy }, src.id);
  const log = logger(row.id);
  const stats = emptyStats();
  await processItems({ source: src, syncJobId: row.id, mode: "discovery", log, stats }, items);
  await finish(row.id, stats.errors ? "PARTIAL" : "SUCCEEDED", stats);
  await prisma.dataSource.update({ where: { id: src.id }, data: { lastSuccessAt: new Date() } });
  return { syncJobId: row.id, stats };
}
