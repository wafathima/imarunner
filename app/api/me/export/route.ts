import { authed, handler } from "@/lib/api";
import { prisma } from "@/lib/db";

/** GET /api/me/export — DPDP data access: everything we hold about the signed-in user. */
export const GET = handler(async () => {
  const u = await authed();
  const data = await prisma.user.findUniqueOrThrow({
    where: { id: u.id },
    select: {
      id: true, email: true, name: true, emailVerifiedAt: true, createdAt: true, lastLoginAt: true, role: { select: { key: true } },
      profile: true, wishlists: { include: { items: { include: { generation: { select: { fullName: true, slug: true } } } } } },
      comparisons: { include: { items: true } }, reviews: { include: { ratings: true } }, priceAlerts: true, notifications: true,
      recommendations: true, sessions: { select: { createdAt: true, expiresAt: true, userAgent: true } },
    },
  });
  const events = await prisma.analyticsEvent.findMany({ where: { userId: u.id }, select: { type: true, path: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 5000 });
  const clicks = await prisma.affiliateClick.findMany({ where: { userId: u.id }, select: { retailerId: true, generationId: true, createdAt: true } });
  return new Response(JSON.stringify({ exportedAt: new Date().toISOString(), account: data, analyticsEvents: events, affiliateClicks: clicks }, null, 2), {
    headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="imarunner-data-${u.id}.json"` },
  });
});
