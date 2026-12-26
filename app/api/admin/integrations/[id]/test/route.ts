import { ApiError, authorize, handler, ok } from "@/lib/api";
import { prisma } from "@/lib/db";
import { getConnector, integrationStatus } from "@/lib/connectors";
import { makeFetch } from "@/lib/connectors/http";

/** POST /api/admin/integrations/:id/test — live connection test (no data written except status). */
export const POST = handler(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  await authorize("integrations.manage");
  const src = await prisma.dataSource.findUnique({ where: { id: (await params).id } });
  if (!src) throw new ApiError(404, "not_found", "Integration not found");
  const st = integrationStatus(src);
  if (st.state === "NOT_CONNECTED" || st.state === "DISABLED") return ok({ ok: false, message: st.detail, status: st });
  try {
    const r = await getConnector(src).healthCheck({ source: src, fetch: makeFetch(src, { maxRetries: 0 }), log: async () => undefined });
    await prisma.dataSource.update({ where: { id: src.id }, data: { lastSuccessAt: new Date(), lastAttemptAt: new Date() } });
    return ok({ ...r, status: integrationStatus({ ...src, lastSuccessAt: new Date() }) });
  } catch (e) {
    await prisma.dataSource.update({ where: { id: src.id }, data: { lastError: (e as Error).message.slice(0, 1000), lastErrorAt: new Date(), lastAttemptAt: new Date() } });
    return ok({ ok: false, message: (e as Error).message });
  }
});
