import { z } from "zod";
import { ApiError, handler, limit, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { hashPassword, passwordSchema } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { defaultRoleId, sendVerification } from "@/lib/auth/accounts";

const schema = z.object({ name: z.string().trim().min(1).max(80), email: z.string().email().max(200).transform((e) => e.toLowerCase().trim()), password: passwordSchema, acceptTerms: z.literal(true, { errorMap: () => ({ message: "Please accept the terms and privacy policy" }) }), marketing: z.boolean().optional() });

export const POST = handler(async (req: Request) => {
  await limit(req, "register", 5, 3600);
  const b = await parseBody(req, schema);
  if (await prisma.user.findUnique({ where: { email: b.email } })) throw new ApiError(409, "email_taken", "An account with this email already exists. Try signing in.");
  const user = await prisma.user.create({
    data: { email: b.email, name: b.name, passwordHash: await hashPassword(b.password), roleId: await defaultRoleId(), profile: { create: { marketingConsentAt: b.marketing ? new Date() : null } }, wishlists: { create: {} } },
  });
  await sendVerification(user.id, user.email);
  await createSession(user.id);
  await prisma.analyticsEvent.create({ data: { type: "signup", userId: user.id } });
  return ok({ id: user.id, emailVerificationSent: true }, 201);
});
