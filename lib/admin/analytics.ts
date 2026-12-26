import { Prisma } from "@prisma/client";
import { prisma } from "../db";

export async function dailyCounts(table: "users" | "analytics_events" | "affiliate_clicks" | "shoe_generations" | "price_history" | "discovery_records", days: number, extraWhere = Prisma.empty) {
  const col = table === "price_history" ? Prisma.raw(`"recordedAt"`) : Prisma.raw(`"createdAt"`);
  const rows = await prisma.$queryRaw<{ d: Date; n: number }[]>`SELECT date_trunc('day', ${col}) d, count(*)::int n FROM ${Prisma.raw(table)} WHERE ${col} > now() - (${days} || ' days')::interval ${extraWhere} GROUP BY 1 ORDER BY 1`;
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(Date.now() - (days - 1 - i) * 86400_000); d.setHours(0, 0, 0, 0);
    return { label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), date: d.toISOString().slice(0, 10), value: rows.find((r) => new Date(r.d).toDateString() === d.toDateString())?.n ?? 0 };
  });
}

export async function analyticsSummary(days = 30) {
  const since = new Date(Date.now() - days * 86400_000);
  const [registrations, activeUsers, sessions, returning, topViewed, topSearches, compares, clicksByRetailer, clicksByBrand, conversions, categories, views, searchesWithResults, searchesTotal, dbGrowth, discoveryByStatus, priceUpdates, validationErrors] = await Promise.all([
    prisma.user.count({ where: { createdAt: { gte: since } } }),
    prisma.analyticsEvent.groupBy({ by: ["userId"], where: { createdAt: { gte: since }, userId: { not: null } } }).then((r) => r.length),
    prisma.analyticsEvent.groupBy({ by: ["sessionKey"], where: { createdAt: { gte: since }, sessionKey: { not: null } } }).then((r) => r.length),
    prisma.$queryRaw<{ n: number }[]>`SELECT count(*)::int n FROM (SELECT "sessionKey" FROM analytics_events WHERE "createdAt" > ${since} AND "sessionKey" IS NOT NULL GROUP BY "sessionKey" HAVING count(DISTINCT date_trunc('day', "createdAt")) > 1) t`.then((r) => r[0]?.n ?? 0),
    prisma.$queryRaw<{ label: string; value: number }[]>`SELECT g."fullName" label, count(*)::int value FROM analytics_events e JOIN shoe_generations g ON g.id = e."entityId" WHERE e.type = 'shoe_view' AND e."createdAt" > ${since} GROUP BY 1 ORDER BY 2 DESC LIMIT 10`,
    prisma.$queryRaw<{ label: string; value: number }[]>`SELECT lower(props->>'q') label, count(*)::int value FROM analytics_events WHERE type = 'search' AND "createdAt" > ${since} GROUP BY 1 ORDER BY 2 DESC LIMIT 10`,
    prisma.$queryRaw<{ label: string; value: number }[]>`SELECT g."fullName" label, count(*)::int value FROM comparison_items ci JOIN comparisons c ON c.id = ci."comparisonId" JOIN shoe_generations g ON g.id = ci."generationId" WHERE c."createdAt" > ${since} GROUP BY 1 ORDER BY 2 DESC LIMIT 10`,
    prisma.$queryRaw<{ label: string; value: number }[]>`SELECT r.name label, count(*)::int value FROM affiliate_clicks a JOIN retailers r ON r.id = a."retailerId" WHERE a."createdAt" > ${since} GROUP BY 1 ORDER BY 2 DESC`,
    prisma.$queryRaw<{ label: string; value: number }[]>`SELECT b.name label, count(*)::int value FROM affiliate_clicks a JOIN shoe_generations g ON g.id = a."generationId" JOIN shoe_models m ON m.id = g."modelId" JOIN brands b ON b.id = m."brandId" WHERE a."createdAt" > ${since} GROUP BY 1 ORDER BY 2 DESC LIMIT 10`,
    prisma.$queryRaw<{ label: string; value: number; commission: number }[]>`SELECT r.name label, count(*)::int value, coalesce(sum(c.commission),0)::float commission FROM affiliate_conversions c JOIN retailers r ON r.id = c."retailerId" WHERE c."occurredAt" > ${since} GROUP BY 1 ORDER BY 3 DESC`,
    prisma.$queryRaw<{ label: string; value: number }[]>`SELECT split_part(path, '/', 3) label, count(*)::int value FROM analytics_events WHERE type = 'page_view' AND path LIKE '/category/%' AND "createdAt" > ${since} GROUP BY 1 ORDER BY 2 DESC LIMIT 10`,
    prisma.analyticsEvent.count({ where: { type: "page_view", createdAt: { gte: since } } }),
    prisma.$queryRaw<{ n: number }[]>`SELECT count(*)::int n FROM analytics_events WHERE type='search' AND "createdAt" > ${since} AND (props->>'results')::int > 0`.then((r) => r[0]?.n ?? 0),
    prisma.analyticsEvent.count({ where: { type: "search", createdAt: { gte: since } } }),
    dailyCounts("shoe_generations", days),
    prisma.discoveryRecord.groupBy({ by: ["status"], where: { createdAt: { gte: since } }, _count: true }),
    dailyCounts("price_history", days),
    prisma.syncLog.count({ where: { message: { startsWith: "validation_failed" }, createdAt: { gte: since } } }),
  ]);
  const clicks = clicksByRetailer.reduce((s, r) => s + r.value, 0);
  return {
    users: { registrations, activeUsers, sessions, returning },
    product: { topViewed, topSearches, compares, categories, searchConversion: searchesTotal ? Math.round((searchesWithResults / searchesTotal) * 1000) / 10 : null, searchesTotal },
    revenue: { clicks, views, ctr: views ? Math.round((clicks / views) * 10000) / 100 : null, clicksByRetailer, clicksByBrand, conversions },
    data: { dbGrowth, discoveryByStatus: discoveryByStatus.map((d) => ({ label: d.status, value: d._count })), priceUpdates, validationErrors },
  };
}
