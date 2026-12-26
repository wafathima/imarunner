import { prisma } from "./db";
import { appUrl } from "./env";
import { emailLayout, enqueueEmail } from "./email";

export type AdminEvent =
  | "admin.new_shoe" | "admin.new_generation" | "admin.major_price_drop" | "admin.product_unavailable"
  | "admin.spec_conflict" | "admin.sync_failed" | "admin.review_reported" | "admin.contact";

export async function notifyAdmins(
  type: AdminEvent,
  title: string,
  body: string,
  opts: { link?: string; severity?: "info" | "warning" | "critical"; dedupeKey?: string; email?: boolean } = {}
) {
  const admins = await prisma.user.findMany({
    where: { deletedAt: null, disabledAt: null, role: { permissions: { some: { permission: { key: "data.view" } } } } },
    include: { adminUser: true },
  });
  let created = 0;
  for (const a of admins) {
    try {
      await prisma.notification.create({
        data: { userId: a.id, type, title, body, link: opts.link, severity: opts.severity ?? "info", dedupeKey: opts.dedupeKey ? `${type}:${opts.dedupeKey}` : null },
      });
      created++;
      if (opts.email !== false && (a.adminUser?.receivesOpsEmail ?? true)) {
        await enqueueEmail(a.email, `[I’m a Runner ops] ${title}`, emailLayout(title, [body], opts.link ? { label: "Open in admin", url: `${appUrl()}${opts.link}` } : undefined), "admin");
      }
    } catch (e) {
      // unique (userId, dedupeKey) violation → already notified
      if (!String((e as Error).message).includes("Unique constraint")) throw e;
    }
  }
  return created;
}

export async function notifyUser(
  userId: string,
  type: string,
  title: string,
  body: string,
  opts: { link?: string; dedupeKey?: string; emailPref?: "notifyPriceDrops" | "notifyNewReleases" | "notifyWishlist" } = {}
) {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { profile: true } });
  if (!user || user.deletedAt) return null;
  let n;
  try {
    n = await prisma.notification.create({ data: { userId, type, title, body, link: opts.link, dedupeKey: opts.dedupeKey ?? null } });
  } catch (e) {
    if (String((e as Error).message).includes("Unique constraint")) return null;
    throw e;
  }
  const p = user.profile;
  const wantsEmail = (p?.notifyEmail ?? true) && (!opts.emailPref || (p?.[opts.emailPref] ?? true));
  if (wantsEmail && user.emailVerifiedAt) {
    await enqueueEmail(user.email, title, emailLayout(title, [body], opts.link ? { label: "View on I’m a Runner", url: `${appUrl()}${opts.link}` } : undefined, "Manage notification preferences at " + appUrl() + "/settings"), type);
    await prisma.notification.update({ where: { id: n.id }, data: { emailStatus: "QUEUED" } });
  }
  return n;
}
