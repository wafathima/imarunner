import { z } from "zod";
import { ApiError, authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { runManualImport } from "@/lib/jobs/runner";

/**
 * POST /api/admin/prices — record a price observed directly from an authorised source
 * (e.g. a partner price sheet). It runs through the same validation pipeline: currency,
 * MRP, URL allow-list, suspicious-change review and genuine-drop detection.
 */
export const POST = handler(async (req: Request) => {
  const u = await authorize("prices.write");
  const b = await parseBody(req, z.object({ listingId: z.string(), price: z.number().positive(), mrp: z.number().positive().nullable().optional(), currency: z.string().length(3).default("INR"), inStock: z.boolean().nullable().optional(), sourceNote: z.string().min(3).max(300) }));
  const l = await prisma.retailerListing.findUnique({ where: { id: b.listingId } });
  if (!l) throw new ApiError(404, "not_found", "Listing not found");
  const r = await runManualImport([{ kind: "product", externalId: l.externalId, title: l.title, url: l.url, price: b.price, mrp: b.mrp ?? null, currency: b.currency, inStock: b.inStock ?? null }], u.id, l.retailerId);
  await audit(u.id, "price.manual", "retailer_listing", l.id, { price: l.price, mrp: l.mrp }, { price: b.price, mrp: b.mrp, note: b.sourceNote });
  return ok(r);
});
