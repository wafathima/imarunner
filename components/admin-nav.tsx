"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Moderation = { pendingReviews: number; reportedReviews: number; flaggedComments: number; total: number } | null;

const GROUPS: { title: string; items: [string, string, string][] }[] = [
  { title: "Overview", items: [["/admin", "Dashboard", "admin.access"], ["/admin/analytics", "Analytics", "analytics.view"], ["/admin/brand-insights", "Brand insights", "analytics.view"]] },
  { title: "Data intelligence", items: [["/admin/data-intelligence", "Shoe Data Intelligence", "data.view"], ["/admin/discovery", "Discovery", "data.view"], ["/admin/approvals", "Approvals", "data.view"], ["/admin/integrations", "Integrations", "data.view"], ["/admin/jobs", "Jobs & sync", "data.view"]] },
  { title: "Catalogue", items: [["/admin/products", "Products", "products.write"], ["/admin/brands", "Brands", "brands.write"], ["/admin/specifications", "Specifications", "specs.write"], ["/admin/images", "Product photos", "retailers.write"]] },
  { title: "Commerce", items: [["/admin/retailers", "Retailers & listings", "retailers.write"], ["/admin/prices", "Prices", "prices.write"], ["/admin/price-history", "Price history", "prices.write"]] },
  { title: "Community & content", items: [["/admin/reviews", "Reviews", "reviews.moderate"], ["/admin/content", "Content (CMS)", "content.write"], ["/admin/social", "Instagram", "content.write"], ["/admin/seo", "SEO", "seo.manage"], ["/admin/sales", "Sale events", "content.write"], ["/admin/placements", "Sponsored placements", "settings.manage"]] },
  { title: "System", items: [["/admin/users", "Users & roles", "users.manage"], ["/admin/settings", "Settings & rules", "settings.manage"], ["/admin/audit-logs", "Audit logs", "audit.view"]] },
];

export function AdminNav({ permissions, pending, unread, role, moderation = null }: { permissions: string[]; pending: number; unread: number; role: string; moderation?: Moderation }) {
  const path = usePathname();
  return (
    <aside className="border-b border-line bg-surface lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r">
      <div className="flex items-center justify-between px-4 py-4 lg:px-5"><p className="text-xs font-semibold uppercase tracking-wider text-muted">Admin · {role.replace("_", " ")}</p>{unread > 0 && <Link href="/notifications" className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-ink">{unread} alerts</Link>}</div>
      <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 no-scrollbar lg:block lg:space-y-5 lg:pb-8">
        {GROUPS.map((g) => {
          const items = g.items.filter(([, , p]) => permissions.includes(p));
          if (!items.length) return null;
          return (
            <div key={g.title} className="contents lg:block">
              <p className="hidden px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted lg:block">{g.title}</p>
              {items.map(([href, label]) => {
                const active = href === "/admin" ? path === "/admin" : path.startsWith(href);
                return (
                  <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex shrink-0 items-center justify-between whitespace-nowrap rounded-xl px-3 py-2 text-sm ${active ? "bg-ink font-semibold text-bg" : "text-ink/80 hover:bg-elevated"}`}>
                    {label}
                    {href === "/admin/approvals" && pending > 0 && <span className={`ml-2 rounded-full px-1.5 text-[10px] font-bold ${active ? "bg-bg text-ink" : "bg-accent text-accent-ink"}`}>{pending}</span>}
                    {href === "/admin/reviews" && moderation && moderation.total > 0 && (
                      <span title={`${moderation.pendingReviews} pending · ${moderation.reportedReviews} reported reviews · ${moderation.flaggedComments} flagged comments`} className={`ml-2 rounded-full px-1.5 text-[10px] font-bold ${active ? "bg-bg text-ink" : "bg-accent text-accent-ink"}`}>
                        {moderation.total}<span className="sr-only"> items need moderation: {moderation.pendingReviews} pending reviews, {moderation.reportedReviews} reported reviews, {moderation.flaggedComments} flagged comments</span>
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
