import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { readingMinutes } from "@/lib/markdown";
import { Breadcrumbs, EmptyState, PageHeader, Badge } from "@/components/ui";

export const metadata: Metadata = { title: "Running shoe guides", description: "Buying guides and technology explainers to help you choose running shoes.", alternates: { canonical: "/guides" } };
export const revalidate = 300;

const TYPES: Record<string, string> = { BUYING_GUIDE: "Buying guide", TECHNOLOGY: "Technology", REVIEW: "Review", COMPARISON: "Comparison", BRAND: "Brand", RELEASE: "Release", RANKING: "Ranking", PRICE_GUIDE: "Price guide" };

export default async function Guides({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const type = (await searchParams).type;
  const articles = await prisma.article.findMany({ where: { status: "PUBLISHED", deletedAt: null, ...(type && TYPES[type] ? { type: type as never } : {}) }, include: { author: { include: { profile: true } } }, orderBy: { publishedAt: "desc" } });
  const [hero, ...rest] = articles;
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Guides" }]} />
      <PageHeader eyebrow="Learn" title="Guides & insights" subtitle="Independent explainers to help you understand running shoe technology and buy with confidence." />
      <div className="-mx-4 mb-8 flex gap-1.5 overflow-x-auto px-4 no-scrollbar"><Link href="/guides" className={`chip shrink-0 ${!type ? "chip-on" : ""}`}>All</Link>{Object.entries(TYPES).map(([k, v]) => <Link key={k} href={`/guides?type=${k}`} className={`chip shrink-0 ${type === k ? "chip-on" : ""}`}>{v}</Link>)}</div>
      {!hero ? <EmptyState title="No articles in this section yet" /> : (
        <>
          <Link href={`/guides/${hero.slug}`} className="card group mb-8 grid overflow-hidden md:grid-cols-2">
            <div className="grid min-h-48 place-items-center bg-gradient-to-br from-accent/90 to-ink p-10 text-white"><span className="font-display text-5xl font-bold opacity-90">{TYPES[hero.type]}</span></div>
            <div className="p-8"><Badge tone="accent">{TYPES[hero.type]}</Badge>{hero.isSponsored && <Badge tone="dark" className="ml-1">Sponsored</Badge>}<h2 className="mt-4 text-3xl font-bold group-hover:text-accent">{hero.title}</h2><p className="mt-3 text-muted">{hero.excerpt}</p><p className="mt-6 text-xs text-muted">{formatDate(hero.publishedAt)} · {readingMinutes(hero.bodyMd)} min read</p></div>
          </Link>
          <div className="grid gap-4 md:grid-cols-3">
            {rest.map((a) => (
              <Link key={a.id} href={`/guides/${a.slug}`} className="card group flex flex-col p-6 hover:shadow-lift">
                <div className="flex gap-1"><Badge tone="accent">{TYPES[a.type]}</Badge>{a.isSponsored && <Badge tone="dark">Sponsored</Badge>}</div>
                <h3 className="mt-3 font-display text-lg font-semibold group-hover:text-accent">{a.title}</h3>
                <p className="mt-2 text-sm text-muted">{a.excerpt}</p>
                <p className="mt-auto pt-4 text-xs text-muted">{formatDate(a.publishedAt)} · {readingMinutes(a.bodyMd)} min read</p>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
