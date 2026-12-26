import type { Prisma } from "@prisma/client";
import { prisma } from "./db";

export async function audit(actorId: string | null, action: string, entityType: string, entityId: string | null, before?: unknown, after?: unknown) {
  await prisma.auditLog.create({
    data: {
      actorId,
      action,
      entityType,
      entityId,
      before: (before ?? undefined) as Prisma.InputJsonValue | undefined,
      after: (after ?? undefined) as Prisma.InputJsonValue | undefined,
    },
  });
  if (actorId) await prisma.adminUser.updateMany({ where: { userId: actorId }, data: { lastAdminActionAt: new Date() } });
}
