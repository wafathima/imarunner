import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { EmptyState, Stars, StatusPill } from "@/components/ui";
import { MyReviewActions } from "@/components/my-review-actions";
export const metadata = { title: "My reviews", robots: { index: false } };
export default async function MyReviews() {
  const u = await requireUser();
  const rs = await prisma.review.findMany({ where: { userId: u.id, deletedAt: null }, include: { generation: true, _count: { select: { media: true } } }, orderBy: { createdAt: "desc" } });
  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">My reviews</h1>
      <p className="mb-4 text-sm text-muted">You can edit or delete your reviews at any time. Edited reviews go back to moderation before they’re shown again.</p>
      {rs.length ? <div className="space-y-3">{rs.map((r) => (
        <MyReviewActions key={r.id} reviewId={r.id}>
          <div className="flex flex-wrap items-center justify-between gap-2"><Link href={`/shoe/${r.generation.slug}#reviews`} className="font-semibold hover:text-accent">{r.generation.fullName}</Link><StatusPill status={r.status} text={r.status === "PENDING" ? "Awaiting moderation" : undefined} /></div>
          <div className="mt-2"><Stars value={r.overall} /></div>
          <h2 className="mt-2 font-medium">{r.title}</h2>
          <p className="mt-1 line-clamp-3 text-sm text-muted">{r.body}</p>
          <p className="mt-2 text-xs text-muted">{formatDate(r.createdAt)} · {r.helpfulCount} found helpful · {r.commentCount} comment{r.commentCount === 1 ? "" : "s"}{r._count.media ? ` · ${r._count.media} photo/video${r._count.media === 1 ? "" : "s"}` : ""}{r.moderationNote ? ` · Moderator: ${r.moderationNote}` : ""}</p>
        </MyReviewActions>
      ))}</div> : <EmptyState icon="★" title="You haven't written any reviews" body="Share your experience to help other runners." />}
    </div>
  );
}
