import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";
import { AdminHeader } from "@/components/admin-page";
import { ActionButton } from "@/components/admin-ui";
import { BulkCheckbox, BulkProvider, type BulkAction } from "@/components/admin-bulk";
import { moderationCounts, type ModerationCounts } from "@/app/api/admin/reviews/moderation";
import { EmptyState, Stars, StatusPill, Badge } from "@/components/ui";
export const metadata = { title: "Reviews" };

const TABS = ["pending", "reported", "approved", "rejected", "comments"] as const;
function Tabs({ tab, counts }: { tab: string; counts: ModerationCounts }) {
  const n: Record<string, number> = { pending: counts.pendingReviews, reported: counts.reportedReviews, comments: counts.flaggedComments };
  return (
    <nav aria-label="Moderation queues" className="flex flex-wrap gap-1.5 text-xs">
      {TABS.map((t) => (
        <Link key={t} href={`?tab=${t}`} aria-current={tab === t ? "page" : undefined} className={`chip capitalize ${tab === t ? "chip-on" : ""}`}>
          {t}{n[t] ? <span className="ml-1.5 rounded-full bg-accent px-1.5 text-[10px] font-bold text-accent-ink">{n[t]}</span> : null}
        </Link>
      ))}
    </nav>
  );
}

const REVIEW_BULK: Record<string, BulkAction[]> = {
  pending: [
    { action: "approve", label: "Approve", done: "approved", tone: "primary" },
    { action: "reject", label: "Reject", done: "rejected", tone: "danger", note: true, confirm: "Each author is notified that their review wasn't published, with your note if you add one." },
  ],
  reported: [
    { action: "resolve_reports", label: "Dismiss reports", done: "cleared of reports" },
    { action: "reject", label: "Reject", done: "rejected", tone: "danger", note: true, confirm: "Rejected reviews are removed from the site and each author is notified." },
  ],
  rejected: [{ action: "approve", label: "Approve", done: "approved", tone: "primary" }],
  approved: [{ action: "reject", label: "Reject", done: "rejected", tone: "danger", note: true, confirm: "Rejected reviews are removed from the site and each author is notified." }],
};
export default async function ReviewsAdmin({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requirePermission("reviews.moderate");
  const tab = (await searchParams).tab ?? "pending";
  const counts = await moderationCounts();
  if (tab === "comments") return <CommentsAdmin counts={counts} />;
  const where = { deletedAt: null, ...(tab === "reported" ? { reportCount: { gt: 0 } } : tab === "approved" ? { status: "APPROVED" as const } : tab === "rejected" ? { status: "REJECTED" as const } : { status: "PENDING" as const }) };
  const reviews = await prisma.review.findMany({ where, include: { generation: true, user: { select: { email: true, name: true, createdAt: true, _count: { select: { reviews: true } } } }, ratings: true, media: { orderBy: { position: "asc" } }, reports: { where: { resolved: false } } }, orderBy: { createdAt: tab === "pending" ? "asc" : "desc" }, take: 50 });
  return (
    <div className="space-y-6">
      <AdminHeader title="Review moderation" subtitle="Only genuine reviews from registered users. Mark “verified purchase” only when you have evidence (e.g. a matched order via a retailer partnership)." />
      <Tabs tab={tab} counts={counts} />
      <BulkProvider ids={reviews.map((r) => r.id)} endpoint="/api/admin/reviews/bulk" actions={REVIEW_BULK[tab] ?? REVIEW_BULK.pending} noun={["review", "reviews"]}>
      {reviews.length ? reviews.map((r) => (
        <article key={r.id} className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3"><span className="pt-1"><BulkCheckbox id={r.id} label={`review “${r.title}”`} /></span><div><Link href={`/shoe/${r.generation.slug}`} className="font-semibold hover:text-accent">{r.generation.fullName}</Link><div className="mt-1 flex items-center gap-2"><Stars value={r.overall} /><StatusPill status={r.status} />{r.verifiedPurchase && <Badge tone="good">verified purchase</Badge>}{r.reportCount > 0 && <Badge tone="bad">{r.reportCount} reports</Badge>}</div></div></div>
            <p className="text-right text-xs text-muted">{r.user.name ?? "—"} · {r.user.email}<br />member since {formatDateTime(r.user.createdAt)} · {r.user._count.reviews} reviews<br />submitted {formatDateTime(r.createdAt)}</p>
          </div>
          <h3 className="mt-3 font-medium">{r.title}</h3>
          <p className="mt-1 whitespace-pre-line text-sm text-ink/85">{r.body}</p>
          <p className="mt-2 text-xs text-muted">{r.ratings.map((x) => `${x.aspect} ${x.score}/5`).join(" · ")}{r.weeklyKm ? ` · ${r.weeklyKm} km/wk` : ""}{r.kmUsed ? ` · ${r.kmUsed} km used` : ""}</p>
          {r.media.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-3">
              {r.media.map((m) => (
                <figure key={m.id} className="w-28">
                  <a href={m.kind === "PHOTO" ? m.url! : `https://www.youtube.com/watch?v=${m.youtubeId}`} target="_blank" rel="noopener noreferrer" className="relative block h-28 w-28 overflow-hidden rounded-xl bg-elevated">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.kind === "PHOTO" ? m.url! : `https://i.ytimg.com/vi/${m.youtubeId}/mqdefault.jpg`} alt={m.kind === "PHOTO" ? "Review photo" : "Review video"} className="h-full w-full object-cover" />
                    {m.kind === "VIDEO" && <span className="absolute inset-0 grid place-items-center bg-black/30 text-xl text-white">▶</span>}
                  </a>
                  <figcaption className="mt-1"><ActionButton url={`/api/admin/reviews/${r.id}/media/${m.id}`} method="DELETE" label="Remove" className="btn-ghost btn-sm w-full text-bad" confirm="Remove this item from the review?" done="Removed" /></figcaption>
                </figure>
              ))}
            </div>
          )}
          {r.reports.length > 0 && <ul className="mt-3 rounded-xl bg-bad/5 p-3 text-xs">{r.reports.map((rep) => <li key={rep.id}>Report: {rep.reason}</li>)}</ul>}
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
            {r.status !== "APPROVED" && <ActionButton url={`/api/admin/reviews/${r.id}`} body={{ action: "approve" }} label="Approve" className="btn-primary btn-sm" done="Approved" />}
            {r.status !== "REJECTED" && <ActionButton url={`/api/admin/reviews/${r.id}`} body={{ action: "reject" }} label="Reject" className="btn-ghost btn-sm text-bad" done="Rejected" />}
            <ActionButton url={`/api/admin/reviews/${r.id}`} body={{ action: r.verifiedPurchase ? "unverify_purchase" : "verify_purchase" }} label={r.verifiedPurchase ? "Remove verified badge" : "Mark verified purchase"} confirm={r.verifiedPurchase ? undefined : "Only mark as verified if you have purchase evidence. Continue?"} />
            {r.reportCount > 0 && <ActionButton url={`/api/admin/reviews/${r.id}`} body={{ action: "resolve_reports" }} label="Resolve reports" />}
          </div>
        </article>
      )) : <EmptyState icon="★" title="Nothing to moderate" />}
      </BulkProvider>
    </div>
  );
}

async function CommentsAdmin({ counts }: { counts: ModerationCounts }) {
  const comments = await prisma.reviewComment.findMany({
    where: { deletedAt: null, OR: [{ reportCount: { gt: 0 } }, { status: "HIDDEN" }] },
    include: { user: { select: { email: true, name: true } }, review: { select: { id: true, title: true, generation: { select: { slug: true, fullName: true } } } }, reports: { where: { resolved: false } } },
    orderBy: [{ status: "desc" }, { reportCount: "desc" }, { createdAt: "desc" }],
    take: 100,
  });
  const recent = await prisma.reviewComment.findMany({ where: { deletedAt: null, status: "VISIBLE", reportCount: 0 }, include: { user: { select: { email: true } }, review: { select: { id: true, generation: { select: { slug: true, fullName: true } } } } }, orderBy: { createdAt: "desc" }, take: 30 });
  const Row = ({ c }: { c: (typeof comments)[number] | (typeof recent)[number] }) => (
    <article className="card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2 text-xs text-muted">
        <span className="flex items-start gap-2"><BulkCheckbox id={c.id} label={`comment by ${c.user.email}`} /><span><Link href={`/shoe/${c.review.generation.slug}#review-${c.review.id}`} className="font-semibold text-ink hover:text-accent">{c.review.generation.fullName}</Link> · {c.user.email} · {formatDateTime(c.createdAt)}</span></span>
        <span className="flex gap-1.5">{c.status === "HIDDEN" && <Badge tone="bad">hidden</Badge>}{c.reportCount > 0 && <Badge tone="bad">{c.reportCount} reports</Badge>}</span>
      </div>
      <p className="mt-2 whitespace-pre-line text-sm">{c.body}</p>
      {"reports" in c && c.reports.length > 0 && <ul className="mt-2 rounded-xl bg-bad/5 p-2 text-xs">{c.reports.map((rep) => <li key={rep.id}>Report: {rep.reason}</li>)}</ul>}
      <div className="mt-3 flex flex-wrap gap-2">
        {c.status === "HIDDEN" ? <ActionButton url={`/api/admin/comments/${c.id}`} body={{ action: "unhide" }} label="Restore" className="btn-primary btn-sm" done="Restored" /> : <ActionButton url={`/api/admin/comments/${c.id}`} body={{ action: "hide" }} label="Hide" done="Hidden" />}
        {c.reportCount > 0 && c.status !== "HIDDEN" && <ActionButton url={`/api/admin/comments/${c.id}`} body={{ action: "resolve_reports" }} label="Dismiss reports" done="Reports dismissed" />}
        <ActionButton url={`/api/admin/comments/${c.id}`} body={{ action: "delete" }} label="Delete" className="btn-ghost btn-sm text-bad" confirm="Delete this comment permanently from public view?" done="Deleted" />
      </div>
    </article>
  );
  return (
    <div className="space-y-6">
      <AdminHeader title="Comment moderation" subtitle="Comments publish immediately for verified members. Links are blocked automatically, and three reports hide a comment until you review it." />
      <Tabs tab="comments" counts={counts} />
      <BulkProvider ids={[...comments, ...recent].map((c) => c.id)} endpoint="/api/admin/comments/bulk" noun={["comment", "comments"]} actions={[
        { action: "hide", label: "Hide", done: "hidden" },
        { action: "unhide", label: "Restore", done: "restored", tone: "primary" },
        { action: "delete", label: "Delete", done: "deleted", tone: "danger", confirm: "Deleted comments, and any replies to them, are removed from public view. This can't be undone from the admin." },
      ]}>
      <section className="space-y-3"><h2 className="font-semibold">Reported or hidden</h2>{comments.length ? comments.map((c) => <Row key={c.id} c={c} />) : <EmptyState icon="✓" title="No reported comments" />}</section>
      <section className="space-y-3"><h2 className="font-semibold">Latest comments</h2>{recent.length ? recent.map((c) => <Row key={c.id} c={c} />) : <p className="text-sm text-muted">No comments yet.</p>}</section>
      </BulkProvider>
    </div>
  );
}
