import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { dashboardMetrics } from "@/lib/admin/metrics";
import { timeAgo } from "@/lib/format";
import { AdminHeader, Panel } from "@/components/admin-page";
import { Stat, StatusPill } from "@/components/ui";

export const metadata = { title: "Dashboard" };

export default async function AdminHome() {
  const u = await requirePermission("admin.access");
  const since7 = new Date(Date.now() - 7 * 86400_000);
  const [m, users, newUsers, clicks7, reviewsPending, reported, alerts, notifications, subscribers] = await Promise.all([
    dashboardMetrics(),
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.user.count({ where: { createdAt: { gte: since7 }, deletedAt: null } }),
    prisma.affiliateClick.count({ where: { createdAt: { gte: since7 } } }),
    prisma.review.count({ where: { status: "PENDING" } }),
    prisma.review.count({ where: { reportCount: { gt: 0 }, status: "APPROVED" } }),
    prisma.priceAlert.count({ where: { status: "ACTIVE" } }),
    prisma.notification.findMany({ where: { userId: u.id, type: { startsWith: "admin." } }, orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.newsletterSubscriber.count({ where: { status: "CONFIRMED" } }),
  ]);
  return (
    <div className="space-y-8">
      <AdminHeader title={`Welcome back${u.name ? `, ${u.name.split(" ")[0]}` : ""}`} subtitle="Live platform overview. Every number is queried from the database." actions={<Link href="/admin/data-intelligence" className="btn-dark btn-sm">Open Data Intelligence →</Link>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
        <Stat label="Published generations" value={m.cards.generations} href="/admin/products" />
        <Stat label="Awaiting approval" value={m.cards.pending} tone={m.cards.pending ? "warn" : undefined} href="/admin/approvals" />
        <Stat label="Failed jobs (24 h)" value={m.cards.failedJobs24h} tone={m.cards.failedJobs24h ? "bad" : undefined} href="/admin/jobs?status=FAILED" />
        <Stat label="Reviews to moderate" value={reviewsPending} hint={reported ? `${reported} reported` : undefined} tone={reviewsPending ? "warn" : undefined} href="/admin/reviews" />
        <Stat label="Registered users" value={users} hint={`+${newUsers} this week`} href="/admin/users" />
        <Stat label="Affiliate clicks (7 d)" value={clicks7} href="/admin/analytics" />
        <Stat label="Active price alerts" value={alerts} />
        <Stat label="Newsletter (confirmed)" value={subscribers} />
        <Stat label="Prices updated today" value={m.cards.pricesUpdatedToday} href="/admin/prices" />
        <Stat label="Discovered today" value={m.cards.discoveredToday} href="/admin/discovery" />
        <Stat label="Background worker" value={m.worker.alive ? "Running" : "Offline"} tone={m.worker.alive ? "good" : "bad"} hint={m.worker.at ? `heartbeat ${timeAgo(m.worker.at)}` : "no heartbeat — start `npm run worker`"} href="/admin/jobs" />
        <Stat label="Connected integrations" value={`${m.integrations.CONNECTED ?? 0} / ${Object.values(m.integrations).reduce((a, b) => a + b, 0)}`} href="/admin/integrations" />
      </div>
      <Panel title="Recent admin alerts" actions={<Link href="/notifications" className="text-xs text-accent">All notifications</Link>}>
        {notifications.length ? <ul className="divide-y divide-line">{notifications.map((n) => <li key={n.id} className="flex items-start justify-between gap-3 px-5 py-3 text-sm"><div><p className="font-medium">{n.link ? <Link href={n.link} className="hover:text-accent">{n.title}</Link> : n.title}</p><p className="text-xs text-muted">{n.body}</p></div><div className="flex shrink-0 items-center gap-2"><StatusPill status={n.severity === "critical" ? "FAILED" : n.severity === "warning" ? "PENDING" : "NEW"} text={n.severity} /><span className="text-xs text-muted">{timeAgo(n.createdAt)}</span></div></li>)}</ul> : <p className="px-5 py-8 text-center text-sm text-muted">No admin alerts yet. Alerts appear when discoveries, conflicts, major price drops or failed syncs occur.</p>}
      </Panel>
    </div>
  );
}
