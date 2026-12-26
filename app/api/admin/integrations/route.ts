import { authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { slugify } from "@/lib/format";
import { assertNoSecrets, integrationSchema as schema } from "@/lib/admin/integrations";

export const POST = handler(async (req: Request) => {
  const u = await authorize("integrations.manage");
  const b = await parseBody(req, schema);
  assertNoSecrets(b.config);
  const src = await prisma.dataSource.create({ data: { ...b, key: `${slugify(b.name)}-${Date.now().toString(36)}`, config: (b.config ?? {}) as object, credentialEnvKeys: b.credentialEnvKeys ?? [] } });
  await audit(u.id, "integration.create", "data_source", src.id, undefined, { ...b });
  return ok(src, 201);
});
