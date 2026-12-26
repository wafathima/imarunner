import { z } from "zod";
import { ApiError, handler, limit, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { compareShoesData, toCompareShoe } from "@/lib/catalog";
import { buildComparison } from "@/lib/compare";
import { getCurrentUser } from "@/lib/auth/session";
import { shortId } from "@/lib/crypto";

const schema = z.object({ generationIds: z.array(z.string().min(1).max(40)).min(2).max(4), save: z.boolean().optional(), title: z.string().max(120).optional() });

/** POST /api/compare — computes a comparison and returns a shareable key. */
export const POST = handler(async (req: Request) => {
  await limit(req, "compare", 60, 60);
  const b = await parseBody(req, schema);
  const ids = [...new Set(b.generationIds)];
  const gens = await compareShoesData(ids);
  if (gens.length < 2) throw new ApiError(422, "not_enough_shoes", "At least two published shoes are required");
  const user = await getCurrentUser();
  if (b.save && !user) throw new ApiError(401, "unauthenticated", "Sign in to save comparisons");
  const c = await prisma.comparison.create({
    data: { shareKey: shortId(10), userId: user?.id, saved: !!b.save, title: b.title ?? gens.map((g) => g.fullName).join(" vs "), items: { create: gens.map((g, i) => ({ generationId: g.id, position: i })) } },
  });
  await prisma.analyticsEvent.create({ data: { type: "compare", userId: user?.id, props: { ids: gens.map((g) => g.id) } } });
  return ok({ shareKey: c.shareKey, url: `/compare?c=${c.shareKey}`, comparison: buildComparison(gens.map(toCompareShoe)) }, 201);
});
