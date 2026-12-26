import { authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { slugify } from "@/lib/format";
import { saleData, saleSchema } from "@/lib/admin/sales-schema";
export const POST = handler(async (req: Request) => {
  const u = await authorize("content.write");
  const b = await parseBody(req, saleSchema);
  const e = await prisma.saleEvent.create({ data: { ...saleData(b), slug: b.slug || slugify(b.name), description: b.description } });
  await audit(u.id, "sale.create", "sale_event", e.id, undefined, b);
  return ok(e, 201);
});
