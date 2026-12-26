import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { compareShoesData, toCard, toCompareShoe } from "@/lib/catalog";
import { buildComparison } from "@/lib/compare";
import { num } from "@/lib/format";
import { appUrl } from "@/lib/env";
import { ComparePicker, CompareView } from "@/components/compare-view";
import { Breadcrumbs, PageHeader } from "@/components/ui";

type P = { searchParams: Promise<{ ids?: string; slugs?: string; c?: string }> };

async function resolveIds(sp: Awaited<P["searchParams"]>) {
  if (sp.c) {
    const c = await prisma.comparison.findUnique({ where: { shareKey: sp.c }, include: { items: { orderBy: { position: "asc" } } } });
    if (c) { await prisma.comparison.update({ where: { id: c.id }, data: { viewCount: { increment: 1 } } }); return c.items.map((i) => i.generationId); }
  }
  if (sp.slugs) {
    const slugs = sp.slugs.split(",").slice(0, 4);
    const gens = await prisma.shoeGeneration.findMany({ where: { slug: { in: slugs } }, select: { id: true, slug: true } });
    return slugs.map((s) => gens.find((g) => g.slug === s)?.id).filter(Boolean) as string[];
  }
  return (sp.ids ?? "").split(",").filter(Boolean).slice(0, 4);
}

export async function generateMetadata({ searchParams }: P): Promise<Metadata> {
  const ids = await resolveIds(await searchParams);
  const gens = ids.length ? await compareShoesData(ids) : [];
  const title = gens.length >= 2 ? `${gens.map((g) => g.fullName).join(" vs ")}` : "Compare running shoes";
  return { title, description: gens.length >= 2 ? `Side-by-side comparison of ${gens.map((g) => g.fullName).join(", ")}: weight, stack, drop, cushioning, price and suitability.` : "Compare up to four running shoes side by side: weight, stack height, drop, cushioning, stability, intended use and prices from Indian retailers.", alternates: { canonical: "/compare" }, robots: gens.length ? { index: false } : undefined };
}

export default async function ComparePage({ searchParams }: P) {
  const sp = await searchParams;
  const ids = await resolveIds(sp);
  const gens = ids.length ? await compareShoesData(ids) : [];
  const popular = await prisma.comparison.findMany({ orderBy: { viewCount: "desc" }, take: 4, where: { viewCount: { gt: 0 } }, include: { items: { include: { generation: { select: { fullName: true } } }, orderBy: { position: "asc" } } } });
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Compare" }]} />
      <PageHeader eyebrow="Comparison engine" title={gens.length >= 2 ? gens.map((g) => g.name).join(" vs ") : "Compare running shoes"} subtitle="Up to four shoes, every spec side by side, with sources and no declared “winner” — the right shoe depends on your running." />
      {gens.length >= 2 ? (
        (() => {
          const shoes = gens.map(toCompareShoe);
          const r = buildComparison(shoes);
          return (
            <>
              <CompareView cols={gens.map((g) => ({ id: g.id, slug: g.slug, name: g.fullName, brand: g.model.brand.name, accent: g.model.brand.accentColor, carbon: g.specification?.plateType === "CARBON", stack: num(g.specification?.heelStackMm), image: toCard(g).imageUrl }))} {...r} />
              {gens.length < 4 && <div className="mt-6 max-w-xl"><ComparePicker selected={gens.map((g) => ({ id: g.id, name: g.fullName }))} /></div>}
            </>
          );
        })()
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <ComparePicker selected={gens.map((g) => ({ id: g.id, name: g.fullName }))} />
            {gens.length === 1 && <p className="mt-3 text-sm text-muted">Selected: <b>{gens[0].fullName}</b>. Add at least one more shoe.</p>}
            <p className="mt-4 text-sm text-muted">Tip: use the <b>+ Compare</b> button on any shoe card to build a comparison while you browse.</p>
          </div>
          <div className="card p-5">
            <h2 className="font-display text-lg font-semibold">Popular comparisons</h2>
            {popular.length ? <ul className="mt-3 space-y-2 text-sm">{popular.map((c) => <li key={c.id}><Link href={`/compare?c=${c.shareKey}`} className="link inline-block py-1">{c.items.map((i) => i.generation.fullName).join(" vs ")}</Link></li>)}</ul> : <p className="mt-2 text-sm text-muted">No comparisons have been shared yet.</p>}
            <h3 className="mt-6 font-semibold">Generation comparisons</h3>
            <ul className="mt-2 space-y-0.5 text-sm">
              {([["nike-pegasus-41", "nike-pegasus-40", "Nike Pegasus 41 vs 40"], ["asics-gel-nimbus-26", "asics-gel-nimbus-25", "ASICS Gel-Nimbus 26 vs 25"], ["brooks-ghost-16", "brooks-ghost-15", "Brooks Ghost 16 vs 15"], ["new-balance-fresh-foam-x-1080-v14", "new-balance-fresh-foam-x-1080-v13", "New Balance 1080 v14 vs v13"]] as const).map(([a, b, l]) => <li key={a}><Link href={`/vs/${a}-vs-${b}`} className="link inline-block py-1">{l}</Link></li>)}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
