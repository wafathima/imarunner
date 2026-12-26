import type { Metadata } from "next";
import Link from "next/link";
import { cardsWhere } from "@/lib/catalog";
import { BEST_DEFAULT_ORDER, BEST_LISTS, BEST_RANKING_NOTE } from "@/lib/best";
import { appUrl } from "@/lib/env";
import { ProductGrid } from "@/components/product-card";
import { Breadcrumbs, EmptyState, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Best running shoes in India", description: "Best running shoes for beginners, daily training, marathons, long distances, lightweight, cushioned, budget and trail running — with transparent criteria.", alternates: { canonical: "/best-running-shoes" } };
export const revalidate = 600;

export default async function Best() {
  const lists = await Promise.all(BEST_LISTS.map(async (b) => ({ ...b, items: await cardsWhere(b.where, b.orderBy ?? BEST_DEFAULT_ORDER, 8) })));
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Best running shoes" }]} />
      <PageHeader eyebrow="Curated" title="Best running shoes" subtitle={BEST_RANKING_NOTE} />
      <nav className="-mx-4 mb-10 flex gap-1.5 overflow-x-auto px-4 no-scrollbar" aria-label="Lists">{lists.map((l) => <a key={l.slug} href={`#${l.slug}`} className="chip shrink-0">{l.title.replace("Best ", "").replace("running shoes ", "").replace(/^for /, "")}</a>)}</nav>
      <div className="space-y-16">
        {lists.map((l) => (
          <section key={l.slug} id={l.slug} className="scroll-mt-24">
            <h2 className="text-2xl font-bold sm:text-3xl">{l.title}</h2>
            <p className="mt-1 text-muted">{l.blurb}</p>
            <p className="mb-5 mt-2 text-xs text-muted"><b>Criteria:</b> {l.criteria}</p>
            {l.items.length ? <ProductGrid items={l.items} /> : <EmptyState title="No qualifying shoes yet" body={l.slug === "budget" ? "This list needs verified current prices, which appear once retailer integrations are connected." : l.slug === "lightweight" ? "This list needs verified weights. Seeded entries without a recorded weight are excluded." : "No shoes currently meet the criteria."} action={<Link href="/running-shoes" className="btn-ghost btn-sm">Browse all shoes</Link>} />}
          </section>
        ))}
      </div>
    </div>
  );
}
