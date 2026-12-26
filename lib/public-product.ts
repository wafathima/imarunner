import { prisma } from "./db";
import { num } from "./format";
import { publicWhere } from "./catalog";

export async function findPublicGeneration(idOrSlug: string) {
  return prisma.shoeGeneration.findFirst({ where: { ...publicWhere, OR: [{ id: idOrSlug }, { slug: idOrSlug }] }, include: { model: { include: { brand: true } }, specification: true, specSources: true, categories: { include: { category: true } }, images: true, variants: true, previousGeneration: { select: { id: true, slug: true } }, nextGeneration: { select: { id: true, slug: true, publishStatus: true } } } });
}

export function serializeGeneration(g: NonNullable<Awaited<ReturnType<typeof findPublicGeneration>>>) {
  const provenance = Object.fromEntries(g.specSources.map((s) => [s.field, { origin: s.origin, verificationStatus: s.verificationStatus, sourceUrl: s.sourceUrl }]));
  return {
    id: g.id, slug: g.slug, name: g.name, fullName: g.fullName, brand: { slug: g.model.brand.slug, name: g.model.brand.name }, model: g.model.name,
    generation: g.generationLabel, releaseYear: g.releaseYear, releaseDate: g.releaseDate, releaseStatus: g.releaseStatus, gender: g.gender,
    description: g.description, officialUrl: g.officialUrl, countryAvailability: g.countryAvailability, dataOrigin: g.dataOrigin, verificationStatus: g.verificationStatus,
    isSponsored: g.isSponsored, categories: g.categories.map((c) => c.category.slug), images: g.images.map((i) => ({ url: i.url, alt: i.alt, credit: i.credit })), colourways: g.variants.map((v) => v.colourway),
    previousGeneration: g.previousGeneration, nextGeneration: g.nextGeneration?.publishStatus === "PUBLISHED" ? { id: g.nextGeneration.id, slug: g.nextGeneration.slug } : null,
    specification: g.specification ? { ...g.specification, heelStackMm: num(g.specification.heelStackMm), forefootStackMm: num(g.specification.forefootStackMm), dropMm: num(g.specification.dropMm), provenance } : null,
    pricing: { lowestVerifiedPrice: num(g.lowestPrice), mrp: num(g.lowestPriceMrp), currency: "INR", lastCheckedAt: g.lastPriceCheckAt },
    rating: { average: num(g.avgRating), count: g.reviewCount },
  };
}
