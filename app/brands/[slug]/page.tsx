import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { filtersFromParams, publicWhere } from "@/lib/catalog";
import { appUrl } from "@/lib/env";
import { clampDesc, fitTitle } from "@/lib/seo";
import { Catalogue } from "@/components/catalogue";
import { Breadcrumbs, PageHeader } from "@/components/ui";

type P = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const b = await prisma.brand.findUnique({ where: { slug: (await params).slug } });
  if (!b) return { title: "Brand not found" };
  const [count, top] = await Promise.all([
    prisma.shoeGeneration.count({ where: { ...publicWhere, model: { brandId: b.id } } }),
    prisma.shoeModel.findMany({ where: { brandId: b.id, deletedAt: null, generations: { some: publicWhere } }, select: { name: true }, orderBy: { generations: { _count: "desc" } }, take: 3 }),
  ]);
  const models = top.map((m) => m.name).join(", ");
  return { title: fitTitle(`${b.name} running shoes in India: models, specs & prices`, `${b.name} running shoes: specs & prices`, `${b.name} running shoes`), description: clampDesc(`Compare all ${count} ${b.name} running shoes${models ? `, including ${models}` : ""}: specifications, runner reviews and prices in India from Amazon, Flipkart, Myntra and more.`), keywords: [`${b.name} running shoes`, `${b.name} running shoes India`, `best ${b.name} running shoes`, ...top.map((m) => `${b.name} ${m.name}`)], alternates: { canonical: `/brands/${b.slug}` } };
}

export default async function BrandPage({ params, searchParams }: P) {
  const { slug } = await params;
  const b = await prisma.brand.findUnique({ where: { slug }, include: { models: { where: { deletedAt: null }, orderBy: { name: "asc" }, include: { generations: { where: publicWhere, orderBy: { releaseYear: { sort: "desc", nulls: "last" } }, select: { slug: true, generationLabel: true, releaseYear: true } } } } } });
  if (!b || b.deletedAt) notFound();
  const filters = { ...filtersFromParams(await searchParams), brand: [slug] };
  const ld = { "@context": "https://schema.org", "@type": "Brand", name: b.name, url: `${appUrl()}/brands/${b.slug}`, sameAs: b.officialUrl ? [b.officialUrl] : undefined };
  return (
    <div className="container-x py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <Breadcrumbs base={appUrl()} items={[{ name: "Brands", href: "/brands" }, { name: b.name }]} />
      <PageHeader eyebrow={b.country ? `${b.country}${b.foundedYear ? ` · since ${b.foundedYear}` : ""}` : "Brand"} title={`${b.name} running shoes`} subtitle={b.description ?? `Every ${b.name} running model on I’m a Runner, with each generation tracked separately.`}>
        {b.officialUrl && <a href={`/go/b/${b.slug}`} target="_blank" rel="sponsored nofollow noopener" className="btn-primary shine btn-sm mt-5">Shop the official {b.name} store</a>}
      </PageHeader>
      {!b.models.some((m) => m.generations.length) ? (
        <div className="card mx-auto max-w-xl p-8 text-center">
          <h2 className="font-display text-lg font-semibold">No verified {b.name} running models yet</h2>
          <p className="mt-2 text-sm text-muted">We only list a model once its name is confirmed from the brand or an authorised retailer — nothing is guessed. Check back soon{b.officialUrl ? `, or browse the official ${b.name} store` : ""}.</p>
          <Link href="/brands" className="btn-ghost btn-sm mt-5">Browse other brands</Link>
        </div>
      ) : (<>
      <section className="mb-10">
        <h2 className="label">Model lines & generations</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {b.models.filter((m) => m.generations.length).map((m) => (
            <div key={m.id} className="card flex items-center justify-between gap-3 px-4 py-3">
              <span className="font-semibold">{m.name}</span>
              <span className="flex flex-wrap justify-end gap-1">{m.generations.map((g) => <Link key={g.slug} href={`/shoe/${g.slug}`} className="chip">{g.generationLabel ?? "View"}</Link>)}</span>
            </div>
          ))}
        </div>
      </section>
      <Catalogue filters={filters} basePath={`/brands/${slug}`} lockedParams={{ brand: slug }} />
      </>)}
    </div>
  );
}
