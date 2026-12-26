import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { cardInclude, publicWhere, toCard } from "@/lib/catalog";
import { formatINR } from "@/lib/format";
import { pairSlug } from "@/lib/growth";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { ProductCard } from "@/components/product-card";
import { Stagger } from "@/components/motion";
import { Icon } from "@/components/icons";

export const metadata: Metadata = { title: "Older-generation running shoe deals", description: "When a new generation launches, the previous one often gets cheaper. Compare old vs new and decide if the upgrade is worth it.", alternates: { canonical: "/older-model-deals" } };
export const revalidate = 600;

export default async function OlderModels() {
  const pairs = await prisma.shoeGeneration.findMany({
    where: { ...publicWhere, nextGeneration: { is: publicWhere } },
    include: { ...cardInclude, nextGeneration: { include: cardInclude } },
    orderBy: { popularityScore: "desc" },
  });
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Older model deals" }]} />
      <PageHeader eyebrow="Smart money" title="Last season's model, still great." subtitle="Each generation is tracked separately, so you can see exactly what changed — and whether the newer one is worth the extra rupees." />
      <Stagger className="grid gap-6 lg:grid-cols-2">
        {pairs.map((p) => {
          const oldC = toCard(p), newC = toCard(p.nextGeneration!);
          const diff = oldC.price && newC.price ? newC.price - oldC.price : null;
          return (
            <div key={p.id} className="card p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="font-display text-lg font-bold">{p.model.name}: {p.generationLabel} <span className="text-muted">vs</span> {p.nextGeneration!.generationLabel}</p>
                <span className="text-xs font-semibold text-accent">{diff === null ? "Prices sync soon" : diff > 0 ? `Save ${formatINR(diff)} with the older one` : diff < 0 ? `Newer is ${formatINR(-diff)} cheaper` : "Same price"}</span>
              </div>
              <div className="grid grid-cols-2 gap-3"><div className="flex flex-col"><p className="mb-1.5 text-xs font-semibold text-muted">Previous</p><div className="flex-1"><ProductCard s={oldC} /></div></div><div className="flex flex-col"><p className="mb-1.5 text-xs font-semibold text-accent">Latest</p><div className="flex-1"><ProductCard s={newC} /></div></div></div>
              <Link href={`/vs/${pairSlug(p.slug, p.nextGeneration!.slug)}`} className="btn-ghost btn-sm mt-4">What changed? <Icon.Arrow size={14} /></Link>
            </div>
          );
        })}
      </Stagger>
    </div>
  );
}
