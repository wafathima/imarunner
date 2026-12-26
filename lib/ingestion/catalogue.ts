import type { DataOrigin, Gender, Prisma, ReleaseStatus } from "@prisma/client";
import { prisma } from "../db";
import { slugify } from "../format";
import { getSetting } from "../settings";
import type { BrandRef, ExistingGeneration, ModelRef } from "../validation/identity";
import { SPEC_FIELDS, type SpecRecord } from "../validation/specs";

export interface IdentityIndex {
  brands: (BrandRef & { id: string })[];
  models: ModelRef[];
  generations: ExistingGeneration[];
}

/** Load the identity index (brands, models, non-deleted generations incl. drafts). */
export async function loadIdentityIndex(): Promise<IdentityIndex> {
  const [brands, models, gens] = await Promise.all([
    prisma.brand.findMany({ where: { deletedAt: null } }),
    prisma.shoeModel.findMany({ where: { deletedAt: null }, include: { brand: true } }),
    prisma.shoeGeneration.findMany({ where: { deletedAt: null }, include: { model: { include: { brand: true } } } }),
  ]);
  return {
    brands: brands.map((b) => ({ id: b.id, slug: b.slug, name: b.name })),
    models: models.map((m) => ({ id: m.id, brandSlug: m.brand.slug, name: m.name })),
    generations: gens.map((g) => ({ id: g.id, brandSlug: g.model.brand.slug, model: g.model.name, generationLabel: g.generationLabel, fullName: g.fullName })),
  };
}

export async function uniqueGenerationSlug(base: string, tx: Prisma.TransactionClient = prisma) {
  let slug = slugify(base);
  for (let i = 2; await tx.shoeGeneration.findUnique({ where: { slug } }); i++) slug = `${slugify(base)}-${i}`;
  return slug;
}

export function cleanSpec(specs: SpecRecord | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!specs) return out;
  for (const f of SPEC_FIELDS) if (specs[f] !== undefined && specs[f] !== null && specs[f] !== "") out[f] = specs[f];
  return out;
}

export interface DraftInput {
  brandId: string;
  brandName: string;
  modelName: string;
  modelId?: string | null;
  generationLabel: string | null;
  generationNumber: number | null;
  gender?: Gender | null;
  description?: string | null;
  officialUrl?: string | null;
  releaseDate?: string | null;
  releaseStatus?: ReleaseStatus | null;
  previousGenerationId?: string | null;
  specs?: SpecRecord;
  origin: DataOrigin;
  dataSourceId: string;
  sourceUrl?: string | null;
}

/** Step 8 of the new-product workflow: create an unpublished draft generation. */
export async function createDraftGeneration(d: DraftInput) {
  return prisma.$transaction(async (tx) => {
    const model = d.modelId
      ? await tx.shoeModel.findUniqueOrThrow({ where: { id: d.modelId } })
      : await tx.shoeModel.upsert({
          where: { brandId_name: { brandId: d.brandId, name: d.modelName } },
          create: { brandId: d.brandId, name: d.modelName, slug: await uniqueModelSlug(`${d.brandName} ${d.modelName}`, tx) },
          update: {},
        });
    const name = [model.name, d.generationLabel].filter(Boolean).join(" ");
    let prev = d.previousGenerationId ?? null;
    if (prev) {
      const taken = await tx.shoeGeneration.findFirst({ where: { previousGenerationId: prev } });
      if (taken) prev = null; // lineage slot already used — admin can link manually
    }
    const releaseDate = d.releaseDate && !Number.isNaN(Date.parse(d.releaseDate)) ? new Date(d.releaseDate) : null;
    const gen = await tx.shoeGeneration.create({
      data: {
        modelId: model.id,
        name,
        fullName: `${d.brandName} ${name}`,
        slug: await uniqueGenerationSlug(`${d.brandName} ${name}`, tx),
        generationLabel: d.generationLabel,
        generationNumber: d.generationNumber,
        gender: d.gender ?? "UNISEX",
        description: d.description?.slice(0, 5000) ?? null,
        officialUrl: d.officialUrl ?? null,
        releaseDate,
        releaseYear: releaseDate?.getFullYear() ?? null,
        releaseStatus: d.releaseStatus ?? "RELEASED",
        previousGenerationId: prev,
        dataOrigin: d.origin,
        verificationStatus: "PENDING",
        publishStatus: "DRAFT",
        countryAvailability: ["IN"],
      },
    });
    const spec = cleanSpec(d.specs);
    if (Object.keys(spec).length) {
      await tx.shoeSpecification.create({ data: { generationId: gen.id, ...(spec as object) } as Prisma.ShoeSpecificationUncheckedCreateInput });
      for (const field of Object.keys(spec)) {
        await tx.specificationSource.create({ data: { generationId: gen.id, field, origin: d.origin, dataSourceId: d.dataSourceId, sourceUrl: d.sourceUrl ?? null, verificationStatus: "PENDING" } });
      }
    }
    await tx.$executeRaw`SELECT runspec_refresh_search_text(${gen.id})`;
    return { generation: gen, model, linkedPrevious: !!prev };
  });
}

async function uniqueModelSlug(base: string, tx: Prisma.TransactionClient) {
  let slug = slugify(base);
  for (let i = 2; await tx.shoeModel.findUnique({ where: { slug } }); i++) slug = `${slugify(base)}-${i}`;
  return slug;
}

/** Only verified, active, in-stock, recently-checked listings count as "current pricing". */
export async function recomputeGenerationPricing(generationId: string) {
  const staleHours = await getSetting("data.staleListingHours");
  const since = new Date(Date.now() - staleHours * 3600_000);
  const listings = await prisma.retailerListing.findMany({
    where: { generationId, status: "ACTIVE", verified: true, price: { not: null }, NOT: { inStock: false }, lastCheckedAt: { gte: since } },
    orderBy: { price: "asc" },
  });
  const best = listings[0];
  const [lastCheck, observed] = await Promise.all([
    prisma.retailerListing.aggregate({ where: { generationId }, _max: { lastCheckedAt: true } }),
    prisma.priceHistory.aggregate({ where: { generationId }, _min: { price: true } }),
  ]);
  await prisma.shoeGeneration.update({
    where: { id: generationId },
    data: { lowestPrice: best?.price ?? null, lowestPriceMrp: best?.mrp ?? null, lowestPriceListingId: best?.id ?? null, lastPriceCheckAt: lastCheck._max.lastCheckedAt ?? null, lowestObservedPrice: observed._min.price ?? null },
  });
  return best ?? null;
}

export async function recomputeReviewStats(generationId: string) {
  const agg = await prisma.review.aggregate({ where: { generationId, status: "APPROVED", deletedAt: null }, _avg: { overall: true }, _count: true });
  await prisma.shoeGeneration.update({ where: { id: generationId }, data: { avgRating: agg._count ? agg._avg.overall : null, reviewCount: agg._count } });
}
