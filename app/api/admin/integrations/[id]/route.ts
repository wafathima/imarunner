import { ApiError, authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { assertNoSecrets, integrationSchema as schema } from "@/lib/admin/integrations";

export const PUT = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("integrations.manage");
  const { id } = await params;
  const b = await parseBody(req, schema.partial());
  try { assertNoSecrets(b.config); } catch (e) { throw new ApiError(422, "secret_in_config", (e as Error).message); }
  const before = await prisma.dataSource.findUnique({ where: { id } });
  if (!before) throw new ApiError(404, "not_found", "Integration not found");
  const after = await prisma.dataSource.update({ where: { id }, data: { ...b, config: b.config ? (b.config as object) : undefined } });
  await audit(u.id, "integration.update", "data_source", id, { ...before, config: before.config }, { ...b });
  return ok(after);
});
