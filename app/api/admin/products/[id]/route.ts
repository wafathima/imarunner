import type { Prisma } from "@prisma/client";
import { notifyShoeChanged } from "@/lib/indexnow";
import { ApiError, authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { generationSchema } from "@/lib/admin/catalog-admin";
import { invalidatePrefix } from "@/lib/redis";

type Ctx = { params: Promise<{ id: string }> };
const TRACKED = ["generationLabel", "releaseYear", "releaseDate", "releaseStatus", "gender", "description", "officialUrl", "previousGenerationId", "publishStatus", "verificationStatus", "isSponsored", "fitSizing", "fitToeBox", "fitNotes"] as const;

/** PUT /api/admin/products/:id — identity/release edits are versioned in specification_history. */
export const PUT = handler(async (req: Request, { params }: Ctx) => {
  const u = await authorize("products.write");
  const { id } = await params;
  const b = await parseBody(req, generationSchema);
  const before = await prisma.shoeGeneration.findUnique({ where: { id }, include: { model: { include: { brand: true } } } });
  if (!before) throw new ApiError(404, "not_found", "Generation not found");
  if (b.previousGenerationId === id) throw new ApiError(422, "lineage", "A generation cannot precede itself");
  const data: Prisma.ShoeGenerationUncheckedUpdateInput = {};
  for (const k of TRACKED) if (k in b) (data as Record<string, unknown>)[k] = k === "releaseDate" ? (b.releaseDate ? new Date(b.releaseDate) : null) : (b as Record<string, unknown>)[k] ?? null;
  if ("generationLabel" in b) { const name = [before.model.name, b.generationLabel].filter(Boolean).join(" "); data.name = name; data.fullName = `${before.model.brand.name} ${name}`; }
  if (b.previousGenerationId === "") data.previousGenerationId = null;
  await prisma.$transaction(async (tx) => {
    for (const k of TRACKED) {
      if (!(k in b)) continue;
      const prev = (before as unknown as Record<string, unknown>)[k];
      const next = (data as Record<string, unknown>)[k];
      if (JSON.stringify(prev ?? null) === JSON.stringify(next ?? null)) continue;
      await tx.specificationHistory.create({ data: { generationId: id, entityType: "generation", entityId: id, field: k, previousValue: JSON.parse(JSON.stringify(prev ?? null)), newValue: JSON.parse(JSON.stringify(next ?? null)), origin: "MANUAL", approvalStatus: "APPROVED", approvedById: u.id } });
    }
    await tx.shoeGeneration.update({ where: { id }, data });
    if (b.categoryIds) { await tx.shoeCategory.deleteMany({ where: { generationId: id } }); await tx.shoeCategory.createMany({ data: b.categoryIds.map((categoryId) => ({ generationId: id, categoryId })) }); }
    await tx.$executeRaw`SELECT runspec_refresh_search_text(${id})`;
  });
  await invalidatePrefix("list:");
  notifyShoeChanged(id);
  await audit(u.id, "product.update", "shoe_generation", id, before, b);
  return ok({ id });
});

/** DELETE /api/admin/products/:id — soft delete (history and price records are preserved). */
export const DELETE = handler(async (_req: Request, { params }: Ctx) => {
  const u = await authorize("products.write");
  const { id } = await params;
  await prisma.shoeGeneration.update({ where: { id }, data: { deletedAt: new Date(), publishStatus: "ARCHIVED" } });
  await audit(u.id, "product.delete", "shoe_generation", id);
  return ok({ deleted: true });
});
