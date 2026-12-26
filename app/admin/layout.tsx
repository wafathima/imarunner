import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { prisma } from "@/lib/db";
import { AdminNav } from "@/components/admin-nav";
import { moderationCounts } from "@/app/api/admin/reviews/moderation";

export const metadata = { title: { default: "Admin", template: "%s · I’m a Runner Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await getCurrentUser();
  if (!u) redirect("/login?next=/admin");
  if (!can(u.permissions, "admin.access")) {
    return <div className="container-x py-24 text-center"><h1 className="text-3xl font-bold">403 — Admin access required</h1><p className="mt-2 text-muted">Your account ({u.email}) doesn't have an administrative role.</p><Link href="/" className="btn-dark mt-6">Back to I’m a Runner</Link></div>;
  }
  const [pending, unread, moderation] = await Promise.all([
    prisma.verificationQueueItem.count({ where: { status: "PENDING" } }),
    prisma.notification.count({ where: { userId: u.id, readAt: null, type: { startsWith: "admin." } } }),
    can(u.permissions, "reviews.moderate") ? moderationCounts() : null,
  ]);
  return (
    <div className="mx-auto flex max-w-[1600px] flex-col lg:flex-row">
      <AdminNav permissions={u.permissions} pending={pending} unread={unread} role={u.role} moderation={moderation} />
      <div className="min-w-0 flex-1 px-4 py-8 sm:px-8">{children}</div>
    </div>
  );
}
