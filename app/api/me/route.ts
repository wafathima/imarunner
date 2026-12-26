import { z } from "zod";
import { authed, handler, ok, parseBody, ApiError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { destroySession } from "@/lib/auth/session";
import { verifyPassword } from "@/lib/auth/password";

const schema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  displayName: z.string().trim().max(60).nullable().optional(),
  bio: z.string().trim().max(500).nullable().optional(),
  runningExperience: z.string().max(40).nullable().optional(),
  weeklyKm: z.number().int().min(0).max(400).nullable().optional(),
  shoeSizeUk: z.number().min(2).max(16).nullable().optional(),
  favouriteBrandIds: z.array(z.string().max(40)).max(20).optional(),
  notifyPriceDrops: z.boolean().optional(), notifyNewReleases: z.boolean().optional(), notifyWishlist: z.boolean().optional(), notifyEmail: z.boolean().optional(),
  marketing: z.boolean().optional(),
});

export const PATCH = handler(async (req: Request) => {
  const u = await authed();
  const { name, marketing, ...p } = await parseBody(req, schema);
  if (name) await prisma.user.update({ where: { id: u.id }, data: { name } });
  await prisma.userProfile.upsert({
    where: { userId: u.id },
    create: { userId: u.id, ...p, ...(marketing !== undefined ? { marketingConsentAt: marketing ? new Date() : null } : {}) },
    update: { ...p, ...(marketing !== undefined ? { marketingConsentAt: marketing ? new Date() : null } : {}) },
  });
  return ok({ updated: true });
});

/** DELETE /api/me — DPDP erasure: removes personal data; approved reviews are anonymised. */
export const DELETE = handler(async (req: Request) => {
  const u = await authed();
  const { password, confirm } = await parseBody(req, z.object({ password: z.string().optional(), confirm: z.literal("DELETE") }));
  const user = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
  if (user.passwordHash && !(password && (await verifyPassword(password, user.passwordHash)))) throw new ApiError(401, "invalid_password", "Password is incorrect");
  if (confirm !== "DELETE") throw new ApiError(422, "confirm", "Type DELETE to confirm");
  await prisma.$transaction(async (tx) => {
    const anonRole = await tx.role.findUniqueOrThrow({ where: { key: "user" } });
    await tx.wishlist.deleteMany({ where: { userId: u.id } });
    await tx.priceAlert.deleteMany({ where: { userId: u.id } });
    await tx.notification.deleteMany({ where: { userId: u.id } });
    await tx.comparison.updateMany({ where: { userId: u.id }, data: { userId: null } });
    await tx.aiRecommendation.updateMany({ where: { userId: u.id }, data: { userId: null } });
    await tx.analyticsEvent.updateMany({ where: { userId: u.id }, data: { userId: null } });
    await tx.userProfile.deleteMany({ where: { userId: u.id } });
    await tx.adminUser.deleteMany({ where: { userId: u.id } });
    await tx.session.deleteMany({ where: { userId: u.id } });
    await tx.authToken.deleteMany({ where: { userId: u.id } });
    await tx.user.update({ where: { id: u.id }, data: { email: `deleted-${u.id}@deleted.invalid`, name: null, passwordHash: null, googleId: null, deletedAt: new Date(), roleId: anonRole.id } });
  });
  await destroySession();
  return ok({ deleted: true });
});
