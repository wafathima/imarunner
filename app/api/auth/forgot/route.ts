import { z } from "zod";
import { handler, limit, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { issueToken } from "@/lib/auth/accounts";
import { emailLayout, enqueueEmail } from "@/lib/email";
import { appUrl } from "@/lib/env";

/** Always returns the same response to prevent account enumeration. */
export const POST = handler(async (req: Request) => {
  await limit(req, "forgot", 5, 3600);
  const { email } = await parseBody(req, z.object({ email: z.string().email().transform((e) => e.toLowerCase().trim()) }));
  const user = await prisma.user.findUnique({ where: { email } });
  if (user && !user.deletedAt && !user.disabledAt) {
    const token = await issueToken(user.id, "PASSWORD_RESET", 1);
    await enqueueEmail(email, "Reset your I’m a Runner password", emailLayout("Reset your password", ["Someone (hopefully you) asked to reset your I’m a Runner password. This link expires in 1 hour. If it wasn't you, ignore this email."], { label: "Choose a new password", url: `${appUrl()}/reset-password?token=${token}` }), "auth");
  }
  return ok({ sent: true });
});
