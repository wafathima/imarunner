/** Data-intelligence metrics. Every number is a live database query — nothing hard-coded. */
import { prisma } from "../db";
import { getSetting } from "../settings";
import { integrationStatus } from "../connectors";
import { workerHeartbeat } from "../jobs/queue";

const startOfDay = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

export async function dashboardMetrics() {
  const today = startOfDay();
  const staleHours = await getSetting("data.staleListingHours");
  const staleDays = await getSetting("data.staleGenerationDays");
  const staleSince = new Date(Date.now() - staleHours * 3600_000);
  const pub = { publishStatus: "PUBLISHED" as const, deletedAt: null };
  const [
    brands, models, generations, discoveredToday, newReleasesToday, pending, pricesUpdatedToday, dropsToday, missingSpecs, failedJobs24h,
    staleListings, outdatedGenerations, specChangesPending, lastSuccess, sources, discoveries7d,
  ] = await Promise.all([
    prisma.brand.count({ where: { deletedAt: null } }),
    prisma.shoeModel.count({ where: { deletedAt: null } }),
    prisma.shoeGeneration.count({ where: pub }),
    prisma.discoveryRecord.count({ where: { createdAt: { gte: today }, status: { notIn: ["IGNORED"] } } }),
    prisma.discoveryRecord.count({ where: { createdAt: { gte: today }, type: { in: ["NEW_GENERATION", "NEW_PRODUCT", "UPCOMING_RELEASE"] } } }),
    prisma.verificationQueueItem.count({ where: { status: "PENDING" } }),
    prisma.priceHistory.count({ where: { recordedAt: { gte: today } } }),
    prisma.priceHistory.count({ where: { recordedAt: { gte: today }, genuineDrop: true } }),
    prisma.shoeGeneration.count({ where: { ...pub, OR: [{ specification: null }, { specification: { weightGrams: null } }, { specification: { dropMm: null } }, { specification: { heelStackMm: null } }] } }),
    prisma.syncJob.count({ where: { status: "FAILED", createdAt: { gte: new Date(Date.now() - 86400_000) } } }),
    prisma.retailerListing.count({ where: { status: "ACTIVE", OR: [{ lastCheckedAt: null }, { lastCheckedAt: { lt: staleSince } }] } }),
    prisma.shoeGeneration.count({ where: { ...pub, verificationStatus: { not: "VERIFIED" }, updatedAt: { lt: new Date(Date.now() - staleDays * 86400_000) } } }),
    prisma.verificationQueueItem.count({ where: { status: "PENDING", changeType: "SPEC_CHANGE" } }),
    prisma.syncJob.findFirst({ where: { status: { in: ["SUCCEEDED", "PARTIAL"] }, dataSourceId: { not: null } }, orderBy: { completedAt: "desc" }, include: { dataSource: true } }),
    prisma.dataSource.findMany({ orderBy: { name: "asc" } }),
    prisma.discoveryRecord.groupBy({ by: ["status"], where: { createdAt: { gte: new Date(Date.now() - 7 * 86400_000) } }, _count: true }),
  ]);
  const unverified = await prisma.shoeGeneration.count({ where: { ...pub, verificationStatus: { not: "VERIFIED" } } });
  const reliability = await sourceReliability();
  const statusCounts = sources.reduce<Record<string, number>>((m, s) => { const st = integrationStatus(s).state; m[st] = (m[st] ?? 0) + 1; return m; }, {});
  return {
    cards: { brands, models, generations, discoveredToday, newReleasesToday, pending, pricesUpdatedToday, dropsToday, missingSpecs, failedJobs24h, staleListings, outdatedGenerations, specChangesPending, unverified },
    lastSuccessfulSync: lastSuccess ? { at: lastSuccess.completedAt, jobType: lastSuccess.jobType, source: lastSuccess.dataSource?.name ?? null } : null,
    integrations: statusCounts,
    reliability,
    discoveries7d: Object.fromEntries(discoveries7d.map((d) => [d.status, d._count])),
    worker: await workerHeartbeat(),
  };
}

/** Per-source success rate over the last 30 days (skipped runs excluded). */
export async function sourceReliability() {
  const since = new Date(Date.now() - 30 * 86400_000);
  const rows = await prisma.syncJob.groupBy({ by: ["dataSourceId", "status"], where: { createdAt: { gte: since }, dataSourceId: { not: null } }, _count: true });
  const sources = await prisma.dataSource.findMany();
  return sources.map((s) => {
    const mine = rows.filter((r) => r.dataSourceId === s.id);
    const ok = mine.filter((r) => r.status === "SUCCEEDED" || r.status === "PARTIAL").reduce((a, r) => a + r._count, 0);
    const failed = mine.filter((r) => r.status === "FAILED").reduce((a, r) => a + r._count, 0);
    const skipped = mine.filter((r) => r.status === "SKIPPED_NOT_CONNECTED").reduce((a, r) => a + r._count, 0);
    const status = integrationStatus(s);
    return { id: s.id, name: s.name, type: s.type, state: status.state, label: status.label, ok, failed, skipped, rate: ok + failed ? Math.round((ok / (ok + failed)) * 1000) / 10 : null, lastSuccessAt: s.lastSuccessAt, lastError: s.lastError };
  });
}

export async function dataHealth() {
  const staleHours = await getSetting("data.staleListingHours");
  const [missingSpec, missingWeight, missingDrop, invalidUrls, brokenLinks, unverified, conflicts, staleListings, dupCandidates] = await Promise.all([
    prisma.shoeGeneration.findMany({ where: { deletedAt: null, publishStatus: "PUBLISHED", specification: null }, select: { id: true, slug: true, fullName: true }, take: 50 }),
    prisma.shoeGeneration.count({ where: { deletedAt: null, publishStatus: "PUBLISHED", specification: { weightGrams: null } } }),
    prisma.shoeGeneration.count({ where: { deletedAt: null, publishStatus: "PUBLISHED", specification: { dropMm: null } } }),
    prisma.syncLog.count({ where: { message: { startsWith: "validation_failed: listing URL" }, createdAt: { gte: new Date(Date.now() - 7 * 86400_000) } } }),
    prisma.retailerListing.findMany({ where: { status: "BROKEN_LINK" }, include: { retailer: true, generation: true }, take: 50 }),
    prisma.shoeGeneration.count({ where: { deletedAt: null, publishStatus: "PUBLISHED", verificationStatus: { in: ["PENDING", "UNVERIFIED"] } } }),
    prisma.shoeGeneration.findMany({ where: { deletedAt: null, verificationStatus: "CONFLICT" }, select: { id: true, slug: true, fullName: true } }),
    prisma.retailerListing.count({ where: { status: "ACTIVE", OR: [{ lastCheckedAt: null }, { lastCheckedAt: { lt: new Date(Date.now() - staleHours * 3600_000) } }] } }),
    prisma.$queryRaw<{ a: string; b: string; an: string; bn: string; sim: number }[]>`
      SELECT a.id a, b.id b, a."fullName" an, b."fullName" bn, similarity(a.search_text, b.search_text)::float sim
      FROM shoe_generations a JOIN shoe_generations b ON a.id < b.id AND a."modelId" <> b."modelId"
      WHERE a."deletedAt" IS NULL AND b."deletedAt" IS NULL AND similarity(a.search_text, b.search_text) > 0.8
      ORDER BY sim DESC LIMIT 25`,
  ]);
  const validationErrors7d = await prisma.syncLog.count({ where: { message: { startsWith: "validation_failed" }, createdAt: { gte: new Date(Date.now() - 7 * 86400_000) } } });
  return { missingSpec, missingWeight, missingDrop, invalidUrls, brokenLinks, unverified, conflicts, staleListings, dupCandidates, validationErrors7d };
}
