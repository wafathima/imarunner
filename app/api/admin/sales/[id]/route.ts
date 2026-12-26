import { authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { saleData, saleSchema } from "@/lib/admin/sales-schema";
export const PUT = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("content.write");
  const { id } = await params;
  const b = await parseBody(req, saleSchema);
  const e = await prisma.saleEvent.update({ where: { id }, data: saleData(b) });
  await audit(u.id, "sale.update", "sale_event", id, undefined, b);
  return ok(e);
});
