import { authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { placementSchema } from "@/lib/admin/placements";
export const PUT = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("settings.manage");
  const { id } = await params;
  const b = await parseBody(req, placementSchema.partial());
  const p = await prisma.placement.update({ where: { id }, data: { ...b, startsAt: b.startsAt ? new Date(b.startsAt) : undefined, endsAt: b.endsAt ? new Date(b.endsAt) : undefined } });
  await audit(u.id, "placement.update", "placement", id, undefined, b);
  return ok(p);
});
export const DELETE = handler(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("settings.manage");
  const { id } = await params;
  await prisma.placement.delete({ where: { id } });
  await audit(u.id, "placement.delete", "placement", id);
  return ok({ deleted: true });
});
