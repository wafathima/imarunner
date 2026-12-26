import { ApiError, authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { slugify } from "@/lib/format";
import { generationSchema } from "@/lib/admin/catalog-admin";
import { uniqueGenerationSlug } from "@/lib/ingestion/catalogue";

/** POST /api/admin/products — create a generation (and model if new). Starts as a draft unless published explicitly. */
export const POST = handler(async (req: Request) => {
  const u = await authorize("products.write");
  const b = await parseBody(req, generationSchema);
  let modelId = b.modelId ?? null;
  if (!modelId) {
    if (!b.brandId || !b.newModelName) throw new ApiError(422, "model_required", "Choose an existing model, or a brand and a new model name");
    const brand = await prisma.brand.findUniqueOrThrow({ where: { id: b.brandId } });
    const m = await prisma.shoeModel.upsert({ where: { brandId_name: { brandId: brand.id, name: b.newModelName } }, create: { brandId: brand.id, name: b.newModelName, slug: slugify(`${brand.name} ${b.newModelName}`) }, update: {} });
    modelId = m.id;
  }
  const model = await prisma.shoeModel.findUniqueOrThrow({ where: { id: modelId }, include: { brand: true } });
  const name = [model.name, b.generationLabel].filter(Boolean).join(" ");
  if (await prisma.shoeGeneration.findFirst({ where: { modelId, generationLabel: b.generationLabel ?? null, deletedAt: null } })) throw new ApiError(409, "duplicate", `${model.brand.name} ${name} already exists`);
  const gen = await prisma.shoeGeneration.create({
    data: {
      modelId, name, fullName: `${model.brand.name} ${name}`, slug: await uniqueGenerationSlug(`${model.brand.name} ${name}`), generationLabel: b.generationLabel ?? null,
      generationNumber: b.generationLabel ? parseInt(b.generationLabel.replace(/^v/i, ""), 10) || null : null, releaseYear: b.releaseYear ?? (b.releaseDate ? new Date(b.releaseDate).getFullYear() : null),
      releaseDate: b.releaseDate ? new Date(b.releaseDate) : null, releaseStatus: b.releaseStatus ?? "RELEASED", gender: b.gender ?? "UNISEX", description: b.description ?? null, officialUrl: b.officialUrl ?? null,
      previousGenerationId: b.previousGenerationId || null, publishStatus: b.publishStatus ?? "DRAFT", verificationStatus: b.verificationStatus ?? "PENDING", isSponsored: b.isSponsored ?? false,
      dataOrigin: "MANUAL", countryAvailability: ["IN"], categories: b.categoryIds ? { create: b.categoryIds.map((categoryId) => ({ categoryId })) } : undefined,
    },
  });
  await prisma.$executeRaw`SELECT runspec_refresh_search_text(${gen.id})`;
  await audit(u.id, "product.create", "shoe_generation", gen.id, undefined, b);
  return ok(gen, 201);
});
