import { z } from "zod";
import { ApiError, authed, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";

export const GET = handler(async () => {
  const u = await authed();
  return ok(await prisma.priceAlert.findMany({ where: { userId: u.id }, include: { generation: { select: { slug: true, fullName: true, lowestPrice: true } } }, orderBy: { createdAt: "desc" } }));
});

export const POST = handler(async (req: Request) => {
  const u = await authed();
  const b = await parseBody(req, z.object({ generationId: z.string().min(1).max(40), targetPrice: z.number().int().min(300).max(100000), size: z.string().max(10).nullable().optional() }));
  const gen = await prisma.shoeGeneration.findFirst({ where: { id: b.generationId, publishStatus: "PUBLISHED", deletedAt: null } });
  if (!gen) throw new ApiError(404, "not_found", "Shoe not found");
  if ((await prisma.priceAlert.count({ where: { userId: u.id, status: "ACTIVE" } })) >= 50) throw new ApiError(422, "too_many_alerts", "You can have up to 50 active alerts");
  const a = await prisma.priceAlert.create({ data: { userId: u.id, generationId: gen.id, targetPrice: b.targetPrice, size: b.size ?? null } });
  return ok(a, 201);
});
