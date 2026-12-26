import { z } from "zod";
import { ApiError, handler, limit, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";

const schema = z.object({ email: z.string().email().transform((e) => e.toLowerCase().trim()), password: z.string().min(1).max(200) });
const DUMMY = "$2a$12$CwTycUXWue0Thq9StjUM0uJ8.7O2bW0eH5Yy3Z5WQ8Z6p4q0xYJ6e";

export const POST = handler(async (req: Request) => {
  await limit(req, "login", 10, 900);
  const b = await parseBody(req, schema);
  const user = await prisma.user.findUnique({ where: { email: b.email } });
  const valid = await verifyPassword(b.password, user?.passwordHash ?? DUMMY); // constant-ish time
  if (!user || !user.passwordHash || !valid || user.deletedAt) throw new ApiError(401, "invalid_credentials", "Email or password is incorrect");
  if (user.disabledAt) throw new ApiError(403, "account_disabled", "This account has been disabled");
  await createSession(user.id);
  return ok({ id: user.id });
});
