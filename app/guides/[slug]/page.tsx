import { draftMode } from "next/headers";
import { AthleteQuote } from "@/components/athlete-quote";
import { GUIDE_ATHLETE } from "@/lib/athletes";
import { clampDesc, fitTitle } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { renderMarkdown, readingMinutes } from "@/lib/markdown";
import { cardsWhere } from "@/lib/catalog";
import { ProductRail } from "@/components/product-card";
import { Breadcrumbs, Badge } from "@/components/ui";

type P = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  return prisma.article.findFirst({ where: { slug, deletedAt: null }, include: { author: { include: { profile: true } }, buyingGuide: { include: { category: true } } } });
}

export const revalidate = 300;

/** Pages are built on first visit, then served from cache. */
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const a = await load((await params).slug);
  if (!a || a.status !== "PUBLISHED") return { title: "Not found" };
  const t = a.seoTitle ?? a.title;
  return { title: fitTitle(t, t.replace(/\s*[:—–(].*$/, "")), description: a.seoDescription ?? a.excerpt ?? undefined, alternates: { canonical: `/guides/${a.slug}` }, openGraph: { type: "article", title: a.title, description: a.excerpt ?? undefined, publishedTime: a.publishedAt?.toISOString(), images: [a.coverImageUrl ?? `/guides/${a.slug}/opengraph-image`] } };
}

export default async function Guide({ params }: P) {
  const a = await load((await params).slug);
  if (!a || (a.status !== "PUBLISHED" && !(await draftMode()).isEnabled)) notFound();
  const author = a.author?.profile?.displayName ?? a.author?.name ?? "I’m a Runner Editorial";
  const related = a.generationIds.length ? await cardsWhere({ id: { in: a.generationIds } }) : a.buyingGuide?.categoryId ? await cardsWhere({ categories: { some: { categoryId: a.buyingGuide.categoryId } } }, undefined, 8) : [];
  const ld = { "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.excerpt, datePublished: a.publishedAt?.toISOString(), dateModified: a.updatedAt.toISOString(), author: { "@type": a.author ? "Person" : "Organization", name: author }, publisher: { "@type": "Organization", name: "I’m a Runner" }, mainEntityOfPage: `${appUrl()}/guides/${a.slug}` };
  return (
    <article className="container-x py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-3xl">
        <Breadcrumbs base={appUrl()} items={[{ name: "Guides", href: "/guides" }, { name: a.title }]} />
        <div className="flex gap-1.5"><Badge tone="accent">{a.type.replace("_", " ").toLowerCase()}</Badge>{a.isSponsored && <Badge tone="dark">Sponsored content</Badge>}</div>
        <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">{a.title}</h1>
        {a.excerpt && <p className="mt-4 text-lg text-muted">{a.excerpt}</p>}
        <p className="mt-6 border-b border-line pb-6 text-sm text-muted">By <b className="text-ink">{author}</b> · {formatDate(a.publishedAt)} · {readingMinutes(a.bodyMd)} min read{a.updatedAt > (a.publishedAt ?? a.createdAt) ? ` · Updated ${formatDate(a.updatedAt)}` : ""}</p>
        <div className="prose-rs mt-6" dangerouslySetInnerHTML={{ __html: renderMarkdown(a.bodyMd) }} />
        {GUIDE_ATHLETE[a.slug] && <AthleteQuote slug={GUIDE_ATHLETE[a.slug]} variant="card" className="mt-12" />}
        {a.author?.profile?.bio && <div className="card mt-12 p-5"><p className="label">About the author</p><p className="font-semibold">{author}</p><p className="mt-1 text-sm text-muted">{a.author.profile.bio}</p></div>}
        <p className="mt-10 rounded-2xl bg-elevated p-4 text-xs text-muted">I’m a Runner editorial content is independent. Information here is general guidance, not medical advice. <Link href="/affiliate-disclosure" className="underline">How we make money</Link>.</p>
      </div>
      {related.length > 0 && <section className="mt-16"><h2 className="mb-5 text-2xl font-bold">Shoes mentioned in this guide</h2><ProductRail items={related} /></section>}
    </article>
  );
}
