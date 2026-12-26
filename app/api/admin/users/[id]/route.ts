import { z } from "zod";
import { ApiError, authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
/** PUT /api/admin/users/:id { roleKey?, disabled? } — super_admin only (users.manage). */
export const PUT = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("users.manage");
  const { id } = await params;
  if (id === u.id) throw new ApiError(422, "self", "You can't change your own role or status");
  const b = await parseBody(req, z.object({ roleKey: z.enum(["user", "editor", "data_steward", "admin", "super_admin"]).optional(), disabled: z.boolean().optional() }));
  const before = await prisma.user.findUniqueOrThrow({ where: { id }, include: { role: true } });
  const role = b.roleKey ? await prisma.role.findUniqueOrThrow({ where: { key: b.roleKey } }) : null;
  const after = await prisma.user.update({ where: { id }, data: { ...(role ? { roleId: role.id } : {}), ...(b.disabled !== undefined ? { disabledAt: b.disabled ? new Date() : null } : {}) } });
  if (role && role.key !== "user") await prisma.adminUser.upsert({ where: { userId: id }, create: { userId: id, title: role.name }, update: { title: role.name } });
  if (role && role.key === "user") await prisma.adminUser.deleteMany({ where: { userId: id } });
  if (b.disabled) await prisma.session.deleteMany({ where: { userId: id } });
  await audit(u.id, "user.update", "user", id, { role: before.role.key, disabledAt: before.disabledAt }, { role: b.roleKey, disabled: b.disabled });
  return ok({ id: after.id });
});
