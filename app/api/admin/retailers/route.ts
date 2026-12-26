import { z } from "zod";
import { authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { slugify } from "@/lib/format";
const schema = z.object({ name: z.string().trim().min(2).max(80), websiteUrl: z.string().url(), allowedDomains: z.string().min(3).max(500), affiliateProgram: z.string().max(120).nullable().optional(), isActive: z.boolean().optional() });
export const POST = handler(async (req: Request) => {
  const u = await authorize("retailers.write");
  const b = await parseBody(req, schema);
  const r = await prisma.retailer.create({ data: { ...b, slug: slugify(b.name), allowedDomains: b.allowedDomains.split(/[,\s]+/).filter(Boolean).map((d) => d.toLowerCase()) } });
  await audit(u.id, "retailer.create", "retailer", r.id, undefined, b);
  return ok(r, 201);
});
