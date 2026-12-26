import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { filtersFromParams } from "@/lib/catalog";
import { appUrl } from "@/lib/env";
import { clampDesc, fitTitle } from "@/lib/seo";
import { Catalogue } from "@/components/catalogue";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import Image from "next/image";

const PHOTOS: Record<string, string> = { "road-running": "road", "trail-running": "trail", "marathon-training": "long-run", "racing-shoes": "track", "daily-trainers": "stairs", "beginner-shoes": "sunset", "recovery-shoes": "wet-road", "tempo-training": "road", "super-trainers": "hero-dawn-run", "carbon-plated": "track", "max-cushion": "long-run", "stability-shoes": "lacing", "neutral-shoes": "stairs", "wide-fit": "lacing" };

type P = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const c = await prisma.category.findUnique({ where: { slug: (await params).slug } });
  if (!c) return { title: "Category not found" };
  const count = await prisma.shoeGeneration.count({ where: { publishStatus: "PUBLISHED", deletedAt: null, categories: { some: { categoryId: c.id } } } });
  const lc = c.name.toLowerCase();
  return { title: fitTitle(`Best ${lc} in India: compare ${count} running shoes`, `Best ${lc} in India`, `${c.name} — running shoes`), description: clampDesc(`${c.description ?? c.name} Compare ${count} ${lc} by weight, drop, cushioning and price in India, with runner reviews.`), keywords: [`best ${lc}`, `best ${lc} India`, `${lc} running shoes`, `${lc} for runners`], alternates: { canonical: `/category/${c.slug}` } };
}

export default async function CategoryPage({ params, searchParams }: P) {
  const { slug } = await params;
  const c = await prisma.category.findUnique({ where: { slug }, include: { guides: { include: { article: true } } } });
  if (!c) notFound();
  const all = await prisma.category.findMany({ orderBy: { position: "asc" } });
  const filters = { ...filtersFromParams(await searchParams), category: [slug] };
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Running shoes", href: "/running-shoes" }, { name: c.name }]} />
      {PHOTOS[slug] && (
        <div className="relative mb-10 h-56 overflow-hidden rounded-[32px] sm:h-72">
          <Image src={`/images/photos/${PHOTOS[slug]}.webp`} alt="" fill priority sizes="100vw" className="animate-[aurora_30s_ease-in-out_infinite] object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#031627]/85 via-[#031627]/40 to-transparent" />
          <div className="absolute bottom-6 left-6 max-w-lg text-white sm:bottom-10 sm:left-10"><p className="serif text-2xl italic text-sky-200">{c.kind === "feature" ? "Feature" : "Run type"}</p><h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl">{c.name}</h1><p className="mt-2 hidden text-white/80 sm:block">{c.description}</p></div>
        </div>
      )}
      <PageHeader eyebrow={PHOTOS[slug] ? undefined : "Category"} title={PHOTOS[slug] ? "" : c.name} subtitle={PHOTOS[slug] ? undefined : c.description}>
        <div className="-mx-4 mt-5 flex gap-1.5 overflow-x-auto px-4 no-scrollbar">{all.map((x) => <Link key={x.id} href={`/category/${x.slug}`} className={`chip shrink-0 ${x.id === c.id ? "chip-on" : ""}`}>{x.name}</Link>)}</div>
        {c.guides.filter((g) => g.article.status === "PUBLISHED").map((g) => <p key={g.id} className="mt-4 text-sm">📘 Guide: <Link className="link" href={`/guides/${g.article.slug}`}>{g.article.title}</Link></p>)}
      </PageHeader>
      <Catalogue filters={filters} basePath={`/category/${slug}`} lockedParams={{ category: slug }} />
    </div>
  );
}
