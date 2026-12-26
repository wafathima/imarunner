import { prisma } from "../db";
import { randomToken, sha256 } from "../crypto";
import { appUrl } from "../env";
import { emailLayout, enqueueEmail } from "../email";

export async function issueToken(userId: string, type: "EMAIL_VERIFY" | "PASSWORD_RESET", ttlHours: number) {
  const token = randomToken(32);
  await prisma.authToken.deleteMany({ where: { userId, type, usedAt: null } });
  await prisma.authToken.create({ data: { userId, type, tokenHash: sha256(token), expiresAt: new Date(Date.now() + ttlHours * 3600_000) } });
  return token;
}

export async function consumeToken(token: string, type: "EMAIL_VERIFY" | "PASSWORD_RESET") {
  const t = await prisma.authToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!t || t.type !== type || t.usedAt || t.expiresAt < new Date()) return null;
  await prisma.authToken.update({ where: { id: t.id }, data: { usedAt: new Date() } });
  return t.userId;
}

export async function sendVerification(userId: string, email: string) {
  const token = await issueToken(userId, "EMAIL_VERIFY", 48);
  await enqueueEmail(email, "Verify your I’m a Runner email", emailLayout("Confirm your email", ["Welcome to I’m a Runner! Confirm your email to enable price alerts and notifications."], { label: "Verify email", url: `${appUrl()}/api/auth/verify?token=${token}` }), "auth");
}

export async function defaultRoleId() {
  return (await prisma.role.findUniqueOrThrow({ where: { key: "user" } })).id;
}
