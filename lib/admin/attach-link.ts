import { z } from "zod";
import { createHash } from "crypto";
import { ApiError } from "../api";
import { prisma } from "../db";
import { audit } from "../audit";
import { validateUrl } from "../validation/commerce";
import { externalIdFromUrl, imageHostAllowed, RETAILER_IMAGE_HOSTS } from "./retailer-links";
import { recomputeGenerationPricing } from "../ingestion/catalogue";

export const linkSchema = z.object({
  retailerId: z.string().min(1),
  affiliateUrl: z.string().url(),
  productUrl: z.string().url().nullable().optional(),
  imageUrl: z.string().url().nullable().optional(),
  title: z.string().max(300).nullable().optional(),
});

/** Attach a real retailer product link (+ optional official image) to a generation. No price is stored. */
export async function attachRetailerLink(generationId: string, b: z.infer<typeof linkSchema>, adminId: string) {
  const [gen, retailer] = await Promise.all([prisma.shoeGeneration.findUnique({ where: { id: generationId } }), prisma.retailer.findUnique({ where: { id: b.retailerId } })]);
  if (!gen || !retailer) throw new ApiError(404, "not_found", "Generation or retailer not found");
  const aff = validateUrl(b.affiliateUrl, retailer.allowedDomains);
  if (!aff.valid) throw new ApiError(422, "invalid_url", `Affiliate URL rejected: ${aff.issues.join(", ")}. Add the domain to the retailer's allowed domains if it is legitimate.`);
  const prod = b.productUrl ? validateUrl(b.productUrl, retailer.allowedDomains) : null;
  if (prod && !prod.valid) throw new ApiError(422, "invalid_url", `Product URL rejected: ${prod.issues.join(", ")}`);
  if (b.imageUrl && !imageHostAllowed(b.imageUrl)) throw new ApiError(422, "invalid_image", `Image must be an https URL from a retailer image CDN (${RETAILER_IMAGE_HOSTS.slice(0, 4).join(", ")}…)`);
  const url = prod?.normalized ?? aff.normalized!;
  const externalId = externalIdFromUrl(url) ?? externalIdFromUrl(b.affiliateUrl) ?? `link-${createHash("sha256").update(url).digest("hex").slice(0, 16)}`;
  const listing = await prisma.retailerListing.upsert({
    where: { retailerId_externalId: { retailerId: retailer.id, externalId } },
    create: { retailerId: retailer.id, externalId, generationId: gen.id, title: b.title || gen.fullName, url, affiliateUrl: aff.normalized, imageUrl: b.imageUrl ?? null, status: "ACTIVE", verified: true, lastCheckedAt: new Date() },
    update: { generationId: gen.id, affiliateUrl: aff.normalized, url, imageUrl: b.imageUrl ?? undefined, status: "ACTIVE", verified: true },
  });
  await prisma.specificationHistory.create({ data: { generationId: gen.id, entityType: "listing", entityId: listing.id, field: "retailer_link", newValue: { retailer: retailer.name, url, image: b.imageUrl ?? null }, origin: "MANUAL", approvalStatus: "APPROVED", approvedById: adminId } });
  await recomputeGenerationPricing(gen.id);
  await audit(adminId, "listing.link", "retailer_listing", listing.id, undefined, b);
  return listing;
}
