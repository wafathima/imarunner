import { handler, limit, ok } from "@/lib/api";
import { facetCounts, filtersFromParams, listShoes } from "@/lib/catalog";
import { prisma } from "@/lib/db";

/** GET /api/search?q=&brand=&category=&priceMax=&sort=&page= — faceted, typo-tolerant search. */
export const GET = handler(async (req: Request) => {
  await limit(req, "search", 120, 60);
  const params = Object.fromEntries(new URL(req.url).searchParams.entries());
  const f = filtersFromParams(params);
  const [result, facets] = await Promise.all([listShoes(f), facetCounts(f)]);
  if (f.q) prisma.analyticsEvent.create({ data: { type: "search", props: { q: f.q, results: result.total } } }).catch(() => undefined);
  return ok({ ...result, facets });
});
