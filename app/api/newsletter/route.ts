import { z } from "zod";
import { handler, limit, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { randomToken, sha256 } from "@/lib/crypto";
import { emailLayout, enqueueEmail } from "@/lib/email";
import { appUrl } from "@/lib/env";

const schema = z.object({ email: z.string().email().max(200).transform((e) => e.toLowerCase().trim()), topics: z.array(z.enum(["releases", "deals", "price_drops", "guides"])).min(1).max(4) });

/** Double opt-in subscription. Always responds the same way to avoid email enumeration. */
export const POST = handler(async (req: Request) => {
  await limit(req, "newsletter", 5, 600);
  const { email, topics } = await parseBody(req, schema);
  const token = randomToken();
  const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });
  if (existing?.status === "CONFIRMED") {
    await prisma.newsletterSubscriber.update({ where: { email }, data: { topics } });
    return ok({ status: "pending_confirmation" });
  }
  const sub = await prisma.newsletterSubscriber.upsert({
    where: { email },
    create: { email, topics, confirmTokenHash: sha256(token), unsubscribeToken: randomToken(24) },
    update: { topics, status: "PENDING", confirmTokenHash: sha256(token) },
  });
  await enqueueEmail(email, "Confirm your I’m a Runner subscription", emailLayout("Confirm your subscription", ["Click below to confirm you'd like I’m a Runner updates. If you didn't request this, ignore this email."], { label: "Confirm subscription", url: `${appUrl()}/api/newsletter/confirm?token=${token}` }, `Unsubscribe any time: ${appUrl()}/api/newsletter/unsubscribe?token=${sub.unsubscribeToken}`), "newsletter");
  return ok({ status: "pending_confirmation" });
});
