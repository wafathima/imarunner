import { z } from "zod";
import { authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
const schema = z.object({ name: z.string().trim().min(2).max(80).optional(), websiteUrl: z.string().url().optional(), allowedDomains: z.string().min(3).max(500).optional(), affiliateProgram: z.string().max(120).nullable().optional(), isActive: z.boolean().optional() });
export const PUT = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("retailers.write");
  const { id } = await params;
  const b = await parseBody(req, schema);
  const before = await prisma.retailer.findUniqueOrThrow({ where: { id } });
  const after = await prisma.retailer.update({ where: { id }, data: { ...b, allowedDomains: b.allowedDomains ? b.allowedDomains.split(/[,\s]+/).filter(Boolean).map((d) => d.toLowerCase()) : undefined } });
  await audit(u.id, "retailer.update", "retailer", id, before, after);
  return ok(after);
});
