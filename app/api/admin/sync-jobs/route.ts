import { authorize, handler, ok } from "@/lib/api";
import { prisma } from "@/lib/db";
/** GET /api/admin/sync-jobs?status=&jobType=&page= */
export const GET = handler(async (req: Request) => {
  await authorize("data.view");
  const sp = new URL(req.url).searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const where = { ...(sp.get("status") ? { status: sp.get("status") as never } : {}), ...(sp.get("jobType") ? { jobType: sp.get("jobType") as never } : {}) };
  const [items, total] = await Promise.all([prisma.syncJob.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * 50, take: 50, include: { dataSource: { select: { name: true } } } }), prisma.syncJob.count({ where })]);
  return ok({ items, total, page });
});
