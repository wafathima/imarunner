import { authed, handler, ok } from "@/lib/api";
import { prisma } from "@/lib/db";
export const DELETE = handler(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authed();
  const r = await prisma.priceAlert.updateMany({ where: { id: (await params).id, userId: u.id }, data: { status: "CANCELLED" } });
  return ok({ cancelled: r.count });
});
