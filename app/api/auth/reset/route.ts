import { z } from "zod";
import { ApiError, handler, limit, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { hashPassword, passwordSchema } from "@/lib/auth/password";
import { consumeToken } from "@/lib/auth/accounts";
import { createSession } from "@/lib/auth/session";

export const POST = handler(async (req: Request) => {
  await limit(req, "reset", 10, 3600);
  const b = await parseBody(req, z.object({ token: z.string().min(10), password: passwordSchema }));
  const userId = await consumeToken(b.token, "PASSWORD_RESET");
  if (!userId) throw new ApiError(400, "invalid_token", "This reset link is invalid or has expired");
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(b.password), emailVerifiedAt: new Date() } });
  await prisma.session.deleteMany({ where: { userId } }); // sign out everywhere
  await createSession(userId);
  return ok({ reset: true });
});
