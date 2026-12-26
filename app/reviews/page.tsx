import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { AUTHOR_SELECT, publicAuthor } from "@/lib/runner-profile";
import { byMostHelpful } from "@/lib/review-rank";
import { AuthorName } from "@/components/author-name";
import { Breadcrumbs, EmptyState, PageHeader, Stars, Badge } from "@/components/ui";

export const metadata: Metadata = { title: "Running shoe reviews", description: "Genuine running shoe reviews from I’m a Runner members and our editorial team.", alternates: { canonical: "/reviews" } };
export const revalidate = 300;

export default async function Reviews({ searchParams }: { searchParams: Promise<{ sort?: string; min?: string }> }) {
  const sp = await searchParams;
  const min = Number(sp.min) || 0;
  const [userReviews, expert] = await Promise.all([
    prisma.review.findMany({ where: { status: "APPROVED", deletedAt: null, overall: { gte: min } }, include: { generation: true, media: { orderBy: { position: "asc" }, take: 4 }, user: { select: AUTHOR_SELECT } }, orderBy: sp.sort === "helpful" ? { helpfulCount: "desc" } : { createdAt: "desc" }, take: sp.sort === "helpful" ? 80 : 40 }),
    prisma.article.findMany({ where: { type: "REVIEW", status: "PUBLISHED", deletedAt: null }, orderBy: { publishedAt: "desc" }, take: 6 }),
  ]);
  // "Most helpful" uses the shared photo-first rule (lib/review-rank.ts); fetch extra so the bonus can lift reviews with photos.
  if (sp.sort === "helpful") userReviews.sort(byMostHelpful()).splice(40);
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Reviews" }]} />
      <PageHeader eyebrow="Community" title="Running shoe reviews" subtitle="User reviews are written by registered runners and moderated. Expert reviews are clearly labelled editorial content." />
      {expert.length > 0 && (
        <section className="mb-12"><h2 className="mb-4 text-xl font-bold">Expert reviews</h2><div className="grid gap-4 md:grid-cols-3">{expert.map((a) => <Link key={a.id} href={`/guides/${a.slug}`} className="card p-5 hover:shadow-lift"><Badge tone="accent">Editorial</Badge><h3 className="mt-3 font-semibold">{a.title}</h3><p className="mt-1 text-sm text-muted">{a.excerpt}</p></Link>)}</div></section>
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="text-xl font-bold">{sp.sort === "helpful" ? "Most helpful user reviews" : "Latest user reviews"}</h2>{sp.sort === "helpful" && <p className="mt-0.5 text-xs text-muted">Ranked by helpful likes. Reviews with photos or videos are shown first. Sponsorship never affects order.</p>}</div>
        <div className="flex gap-1.5 text-sm">
          <Link href={`/reviews?sort=newest${min ? `&min=${min}` : ""}`} className={`chip ${sp.sort !== "helpful" ? "chip-on" : ""}`}>Newest</Link>
          <Link href={`/reviews?sort=helpful${min ? `&min=${min}` : ""}`} className={`chip ${sp.sort === "helpful" ? "chip-on" : ""}`}>Most helpful</Link>
          {[4, 3].map((m) => <Link key={m} href={`/reviews?min=${min === m ? 0 : m}${sp.sort ? `&sort=${sp.sort}` : ""}`} className={`chip ${min === m ? "chip-on" : ""}`}>{m}★+</Link>)}
        </div>
      </div>
      {userReviews.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {userReviews.map((r) => (
            <article key={r.id} className="card p-5">
              <div className="flex items-center justify-between"><Link href={`/shoe/${r.generation.slug}#reviews`} className="font-semibold hover:text-accent">{r.generation.fullName}</Link><Stars value={r.overall} /></div>
              <h3 className="mt-2 text-sm font-semibold">{r.title}</h3>
              <p className="mt-1 line-clamp-3 text-sm text-ink/80">{r.body}</p>
              {r.media.length > 0 && (
                <div className="mt-3 flex gap-2">
                  {r.media.map((m) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <Link key={m.id} href={`/shoe/${r.generation.slug}#review-${r.id}`} className="relative h-16 w-16 overflow-hidden rounded-xl bg-elevated"><img src={m.kind === "PHOTO" ? m.url! : `https://i.ytimg.com/vi/${m.youtubeId}/mqdefault.jpg`} alt={m.kind === "PHOTO" ? `Runner photo of the ${r.generation.fullName}` : `Runner video about the ${r.generation.fullName}`} loading="lazy" className="h-full w-full object-cover" />{m.kind === "VIDEO" && <span className="absolute inset-0 grid place-items-center bg-black/25 text-white">▶</span>}</Link>
                  ))}
                </div>
              )}
              <p className="mt-3 text-xs text-muted"><AuthorName {...publicAuthor(r.user)} /> · {formatDate(r.createdAt)}{r.verifiedPurchase ? " · ✓ Verified purchase" : ""}{r.helpfulCount ? ` · ${r.helpfulCount} found helpful` : ""}{r.commentCount ? ` · ${r.commentCount} comment${r.commentCount > 1 ? "s" : ""}` : ""}</p>
            </article>
          ))}
        </div>
      ) : <EmptyState title="No reviews published yet" body="I’m a Runner only shows genuine reviews from registered runners — we never seed or import fabricated reviews." action={<Link href="/running-shoes" className="btn-dark">Find a shoe to review</Link>} />}
    </div>
  );
}
