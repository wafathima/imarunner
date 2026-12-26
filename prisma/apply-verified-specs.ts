import type { PrismaClient } from "@prisma/client";
import { VERIFIED_SPECS } from "./verified-specs";

const NUMERIC = ["weightGrams", "heelStackMm", "forefootStackMm", "dropMm"] as const;
const EDITORIAL_NOTE = "Editorial classification by I’m a Runner, based on the brand’s positioning of this model.";

export const catalogueDescription = (fullName: string, brandName: string) =>
  `${fullName.startsWith(brandName) ? fullName : `${brandName} ${fullName}`}: specifications with their sources, price in India, comparisons and runner reviews. Anything we have not yet confirmed from a published source is marked “Not yet verified”.`;

/**
 * Removes demo-seed placeholders:
 *  - numeric specs that were never sourced are cleared (shown as "Not yet verified" instead of guessed),
 *  - classification fields (cushioning, stability, usage…) are relabelled as editorial assessments,
 *  - generic seed descriptions are replaced.
 */
export async function cleanDemoData(prisma: PrismaClient) {
  const demo = await prisma.specificationSource.findMany({ where: { origin: "DEMO_SEED" }, select: { id: true, generationId: true, field: true } });
  const numericByGen = new Map<string, string[]>();
  for (const d of demo) if ((NUMERIC as readonly string[]).includes(d.field)) numericByGen.set(d.generationId, [...(numericByGen.get(d.generationId) ?? []), d.field]);
  for (const [generationId, fields] of numericByGen) {
    await prisma.shoeSpecification.updateMany({ where: { generationId }, data: Object.fromEntries(fields.map((f) => [f, null])) });
    await prisma.specificationSource.deleteMany({ where: { generationId, field: { in: fields }, origin: "DEMO_SEED" } });
  }
  await prisma.specificationSource.updateMany({ where: { origin: "DEMO_SEED" }, data: { origin: "EDITORIAL", verificationStatus: "UNVERIFIED", note: EDITORIAL_NOTE } });

  const gens = await prisma.shoeGeneration.findMany({ where: { OR: [{ dataOrigin: "DEMO_SEED" }, { description: { startsWith: "Seeded catalogue entry" } }, { description: { contains: " running shoe from " } }] }, select: { id: true, fullName: true, description: true, dataOrigin: true, model: { select: { brand: { select: { name: true } } } } } });
  for (const g of gens) {
    await prisma.shoeGeneration.update({
      where: { id: g.id },
      data: {
        dataOrigin: g.dataOrigin === "DEMO_SEED" ? "EDITORIAL" : undefined,
        description: !g.description || g.description.startsWith("Seeded catalogue entry") || g.description.includes(" running shoe from ") ? catalogueDescription(g.fullName, g.model.brand.name) : undefined,
      },
    });
  }
}

/** Writes researched, sourced specifications. Safe to re-run. */
export async function applyVerifiedSpecs(prisma: PrismaClient) {
  let applied = 0;
  for (const v of VERIFIED_SPECS) {
    const gen = await prisma.shoeGeneration.findUnique({ where: { slug: v.slug }, select: { id: true } });
    if (!gen) { console.warn(`verified-specs: no generation ${v.slug}`); continue; }
    const values: Record<string, number | string | null> = {};
    if (v.weightG != null) { values.weightGrams = v.weightG; values.weightReference = v.weightRef ?? null; }
    if (v.heelMm != null) values.heelStackMm = v.heelMm;
    if (v.forefootMm != null) values.forefootStackMm = v.forefootMm;
    if (v.dropMm != null) values.dropMm = v.dropMm;
    await prisma.shoeSpecification.upsert({ where: { generationId: gen.id }, create: { generationId: gen.id, ...values }, update: values });
    for (const field of NUMERIC) {
      if (values[field] == null) continue;
      const data = { origin: "OFFICIAL" as const, sourceUrl: v.source, verificationStatus: "VERIFIED" as const, note: v.note, recordedAt: new Date() };
      await prisma.specificationSource.upsert({ where: { generationId_field: { generationId: gen.id, field } }, create: { generationId: gen.id, field, ...data }, update: data });
    }
    applied++;
  }
  return applied;
}

// Run directly: npx tsx prisma/apply-verified-specs.ts
if (process.argv[1]?.endsWith("apply-verified-specs.ts")) {
  (async () => {
    const { PrismaClient } = await import("@prisma/client");
    const prisma = new PrismaClient();
    await cleanDemoData(prisma);
    const n = await applyVerifiedSpecs(prisma);
    await prisma.$executeRawUnsafe(`SELECT runspec_refresh_search_text(NULL)`).catch(() => undefined);
    console.log(`Applied sourced specs to ${n} shoes`);
    await prisma.$disconnect();
  })();
}
