import { ApiError, authorize, handler, ok } from "@/lib/api";
import { prisma } from "@/lib/db";
import { parseCsv } from "@/lib/connectors/feed";
import { attachRetailerLink } from "@/lib/admin/attach-link";

/**
 * POST multipart { file } — bulk-attach retailer links and official images.
 * CSV columns: slug, retailer (amazon-in | flipkart | myntra | ajio | tata-cliq | …), affiliate_url, image_url, product_url
 */
export const POST = handler(async (req: Request) => {
  const u = await authorize("retailers.write");
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) throw new ApiError(422, "file_required", "Attach a CSV file");
  const rows = parseCsv(await file.text());
  if (!rows.length || rows.length > 1000) throw new ApiError(422, "rows", "Provide 1–1000 rows");
  const retailers = await prisma.retailer.findMany();
  const results: { row: number; slug: string; ok: boolean; error?: string }[] = [];
  for (const [i, r] of rows.entries()) {
    try {
      const gen = await prisma.shoeGeneration.findUnique({ where: { slug: r.slug } });
      if (!gen) throw new Error(`Unknown shoe slug "${r.slug}"`);
      const ret = retailers.find((x) => x.slug === r.retailer || x.name.toLowerCase() === (r.retailer ?? "").toLowerCase());
      if (!ret) throw new Error(`Unknown retailer "${r.retailer}"`);
      await attachRetailerLink(gen.id, { retailerId: ret.id, affiliateUrl: r.affiliate_url, imageUrl: r.image_url || null, productUrl: r.product_url || null }, u.id);
      results.push({ row: i + 2, slug: r.slug, ok: true });
    } catch (e) {
      results.push({ row: i + 2, slug: r.slug, ok: false, error: (e as Error).message });
    }
  }
  return ok({ total: rows.length, attached: results.filter((x) => x.ok).length, failed: results.filter((x) => !x.ok) });
});
