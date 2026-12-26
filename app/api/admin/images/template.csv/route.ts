import { authorize, handler } from "@/lib/api";
import { prisma } from "@/lib/db";
/** CSV template pre-filled with every published shoe that has no original photo yet. */
export const GET = handler(async () => {
  await authorize("retailers.write");
  const gens = await prisma.shoeGeneration.findMany({ where: { publishStatus: "PUBLISHED", deletedAt: null, images: { none: {} }, listings: { none: { imageUrl: { not: null }, status: "ACTIVE" } } }, orderBy: { fullName: "asc" }, select: { slug: true, fullName: true } });
  const csv = ["slug,retailer,affiliate_url,image_url,product_url,shoe_name", ...gens.map((g) => `${g.slug},amazon-in,,,,"${g.fullName}"`)].join("\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="imarunner-product-images.csv"' } });
});
