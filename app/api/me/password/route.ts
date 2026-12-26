import { z } from "zod";
import { ApiError, handler, limit, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { getCurrentUser, createSession } from "@/lib/auth/session";
import { hashPassword, passwordSchema, verifyPassword } from "@/lib/auth/password";

/** POST { currentPassword?, newPassword } — change your password (or set one, for Google sign-in accounts). Signs out other devices. */
export const POST = handler(async (req: Request) => {
  const me = await getCurrentUser();
  if (!me) throw new ApiError(401, "unauthenticated", "Please sign in");
  await limit(req, `password:${me.id}`, 5, 900);
  const b = await parseBody(req, z.object({ currentPassword: z.string().max(128).optional(), newPassword: passwordSchema }));
  const user = await prisma.user.findUniqueOrThrow({ where: { id: me.id }, select: { passwordHash: true, emailVerifiedAt: true } });
  if (user.passwordHash) {
    if (!b.currentPassword || !(await verifyPassword(b.currentPassword, user.passwordHash))) throw new ApiError(400, "wrong_password", "Your current password is not correct");
    if (await verifyPassword(b.newPassword, user.passwordHash)) throw new ApiError(422, "same_password", "Choose a password you haven't used here before");
  } else if (!user.emailVerifiedAt) {
    throw new ApiError(403, "email_unverified", "Verify your email before setting a password");
  }
  await prisma.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(b.newPassword) } });
  await prisma.session.deleteMany({ where: { userId: me.id } }); // sign out everywhere…
  await createSession(me.id); // …except here
  await audit(me.id, user.passwordHash ? "account.password_change" : "account.password_set", "user", me.id);
  return ok({ changed: true });
});
