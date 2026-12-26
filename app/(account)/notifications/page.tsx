import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { timeAgo } from "@/lib/format";
import { MarkAllRead } from "@/components/account-forms";
import { EmptyState } from "@/components/ui";
export const metadata = { title: "Notifications", robots: { index: false } };
export default async function Notifications() {
  const u = await requireUser();
  const ns = await prisma.notification.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div>
      <div className="mb-4 flex items-center justify-between"><h1 className="text-2xl font-bold">Notifications</h1>{ns.some((n) => !n.readAt) && <MarkAllRead />}</div>
      {ns.length ? <ul className="card divide-y divide-line">{ns.map((n) => (
        <li key={n.id} className={`flex gap-3 px-5 py-4 ${n.readAt ? "" : "bg-accent-soft/30"}`}>
          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.readAt ? "bg-transparent" : n.severity === "critical" ? "bg-bad" : n.severity === "warning" ? "bg-warn" : "bg-accent"}`} aria-hidden />
          <div className="min-w-0 flex-1"><p className="font-medium">{n.link ? <Link href={n.link} className="hover:text-accent">{n.title}</Link> : n.title}</p><p className="text-sm text-muted">{n.body}</p><p className="mt-1 text-xs text-muted">{timeAgo(n.createdAt)}{n.readAt ? "" : " · unread"}</p></div>
        </li>))}</ul> : <EmptyState icon="🔔" title="No notifications" body="Price alerts, new releases and wishlist updates will appear here." />}
      <p className="mt-4 text-xs text-muted">Manage what you receive in <Link href="/settings" className="link">Settings</Link>.</p>
    </div>
  );
}
