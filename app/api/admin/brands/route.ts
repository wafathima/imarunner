import { z } from "zod";
import { ApiError, authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { slugify } from "@/lib/format";
const brandSchema = z.object({ name: z.string().trim().min(2).max(60), country: z.string().max(60).nullable().optional(), foundedYear: z.number().int().min(1800).max(2100).nullable().optional(), description: z.string().max(2000).nullable().optional(), officialUrl: z.string().url().nullable().optional(), accentColor: z.string().regex(/^#[0-9a-f]{6}$/i).nullable().optional(), isActive: z.boolean().optional() });
export const POST = handler(async (req: Request) => {
  const u = await authorize("brands.write");
  const b = await parseBody(req, brandSchema);
  if (await prisma.brand.findFirst({ where: { OR: [{ name: b.name }, { slug: slugify(b.name) }] } })) throw new ApiError(409, "duplicate", "Brand already exists");
  const brand = await prisma.brand.create({ data: { ...b, slug: slugify(b.name), logoText: b.name } });
  await audit(u.id, "brand.create", "brand", brand.id, undefined, b);
  return ok(brand, 201);
});
