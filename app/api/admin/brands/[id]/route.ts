import { z } from "zod";
import { authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
const schema = z.object({ name: z.string().trim().min(2).max(60).optional(), country: z.string().max(60).nullable().optional(), foundedYear: z.number().int().min(1800).max(2100).nullable().optional(), description: z.string().max(2000).nullable().optional(), officialUrl: z.string().url().nullable().optional(), accentColor: z.string().regex(/^#[0-9a-f]{6}$/i).nullable().optional(), isActive: z.boolean().optional() });
export const PUT = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("brands.write");
  const { id } = await params;
  const b = await parseBody(req, schema);
  const before = await prisma.brand.findUniqueOrThrow({ where: { id } });
  const after = await prisma.brand.update({ where: { id }, data: b });
  if (b.name && b.name !== before.name) await prisma.$executeRaw`SELECT runspec_refresh_search_text(NULL)`;
  await audit(u.id, "brand.update", "brand", id, before, after);
  return ok(after);
});
