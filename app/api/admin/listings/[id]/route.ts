import { z } from "zod";
import { authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { recomputeGenerationPricing } from "@/lib/ingestion/catalogue";
/** PUT /api/admin/listings/:id { generationId?, status? } — manual matching / removal. */
export const PUT = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("retailers.write");
  const { id } = await params;
  const b = await parseBody(req, z.object({ generationId: z.string().nullable().optional(), status: z.enum(["ACTIVE", "UNAVAILABLE", "BROKEN_LINK", "PENDING_MATCH", "REMOVED"]).optional() }));
  const before = await prisma.retailerListing.findUniqueOrThrow({ where: { id } });
  const after = await prisma.retailerListing.update({ where: { id }, data: { ...b, ...(b.generationId ? { verified: true, status: b.status ?? "ACTIVE" } : {}) } });
  for (const g of new Set([before.generationId, after.generationId].filter(Boolean) as string[])) await recomputeGenerationPricing(g);
  await prisma.specificationHistory.create({ data: { generationId: after.generationId, entityType: "listing", entityId: id, field: "match/status", previousValue: { generationId: before.generationId, status: before.status }, newValue: { generationId: after.generationId, status: after.status }, origin: "MANUAL", approvalStatus: "APPROVED", approvedById: u.id } });
  await audit(u.id, "listing.update", "retailer_listing", id, before, after);
  return ok(after);
});
