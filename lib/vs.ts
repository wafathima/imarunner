import { prisma } from "./db";
import { publicWhere } from "./catalog";
import { RIVAL_PAIRS } from "./growth";

export async function vsPairs() {
  const gens = await prisma.shoeGeneration.findMany({ where: publicWhere, select: { slug: true, fullName: true, nextGeneration: { select: { slug: true, fullName: true, publishStatus: true, deletedAt: true } } } });
  const by = new Map(gens.map((g) => [g.slug, g.fullName]));
  const rivals = RIVAL_PAIRS.filter(([a, b]) => by.has(a) && by.has(b)).map(([a, b]) => ({ a, b, an: by.get(a)!, bn: by.get(b)!, kind: "rival" as const }));
  const gensPairs = gens.filter((g) => g.nextGeneration && g.nextGeneration.publishStatus === "PUBLISHED" && !g.nextGeneration.deletedAt).map((g) => ({ a: g.slug, b: g.nextGeneration!.slug, an: g.fullName, bn: g.nextGeneration!.fullName, kind: "generation" as const }));
  return { rivals, gensPairs };
}

