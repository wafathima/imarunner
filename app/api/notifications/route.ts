import { z } from "zod";
import { authed, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
export const GET = handler(async () => { const u = await authed(); return ok(await prisma.notification.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, take: 100 })); });
/** POST { ids?: string[] } — mark as read (all when ids omitted) */
export const POST = handler(async (req: Request) => {
  const u = await authed();
  const { ids } = await parseBody(req, z.object({ ids: z.array(z.string()).max(200).optional() }));
  const r = await prisma.notification.updateMany({ where: { userId: u.id, readAt: null, ...(ids ? { id: { in: ids } } : {}) }, data: { readAt: new Date() } });
  return ok({ marked: r.count });
});
