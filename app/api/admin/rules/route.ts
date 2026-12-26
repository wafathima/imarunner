import { z } from "zod";
import { ChangeType, PublishingMode } from "@prisma/client";
import { authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { allRules } from "@/lib/ingestion/rules";

export const GET = handler(async () => { await authorize("data.view"); return ok(await allRules()); });

/** PUT /api/admin/rules { changeType, mode, requireVerifiedSource } */
export const PUT = handler(async (req: Request) => {
  const u = await authorize("settings.manage");
  const b = await parseBody(req, z.object({ changeType: z.nativeEnum(ChangeType), mode: z.nativeEnum(PublishingMode), requireVerifiedSource: z.boolean().optional() }));
  const before = await prisma.publishingRule.findUnique({ where: { changeType: b.changeType } });
  const after = await prisma.publishingRule.upsert({ where: { changeType: b.changeType }, create: { ...b, updatedById: u.id }, update: { ...b, updatedById: u.id } });
  await audit(u.id, "rule.update", "publishing_rule", b.changeType, before, after);
  return ok(after);
});
