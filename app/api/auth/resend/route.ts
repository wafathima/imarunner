import { authed, handler, limit, ok } from "@/lib/api";
import { sendVerification } from "@/lib/auth/accounts";
export const POST = handler(async (req: Request) => {
  await limit(req, "resend", 3, 3600);
  const u = await authed();
  if (!u.emailVerified) await sendVerification(u.id, u.email);
  return ok({ sent: !u.emailVerified });
});
