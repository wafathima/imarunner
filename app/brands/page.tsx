import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { publicWhere } from "@/lib/catalog";
import { appUrl } from "@/lib/env";
import { Breadcrumbs, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Running shoe brands", description: "Every running shoe brand on I’m a Runner — Nike, ASICS, Adidas, HOKA, Brooks, New Balance, Saucony, On, Puma, Mizuno and more.", alternates: { canonical: "/brands" } };
export const revalidate = 600;

export default async function Brands() {
  const brands = await prisma.brand.findMany({
    where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" },
    include: { models: { where: { deletedAt: null }, include: { generations: { where: publicWhere, select: { id: true, releaseYear: true, lowestPrice: true } } } } },
  });
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Brands" }]} />
      <PageHeader eyebrow="Brand directory" title="Running shoe brands" subtitle={`${brands.length} brands, every model and generation tracked independently.`} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {brands.map((b) => {
          const gens = b.models.flatMap((m) => m.generations);
          const latest = Math.max(0, ...gens.map((g) => g.releaseYear ?? 0));
          const priced = gens.filter((g) => g.lowestPrice).length;
          return (
            <Link key={b.id} href={`/brands/${b.slug}`} className="card group relative overflow-hidden p-6 transition hover:-translate-y-0.5 hover:shadow-lift">
              <span className="absolute inset-x-0 top-0 h-1" style={{ background: b.accentColor ?? "rgb(var(--accent))" }} />
              <div className="flex items-start justify-between">
                <h2 className="font-display text-2xl font-bold group-hover:text-accent">{b.name}</h2>
                <span className="text-xs text-muted">{b.country}</span>
              </div>
              <dl className="mt-6 grid grid-cols-3 gap-2 text-sm">
                <div><dt className="text-xs text-muted">Models</dt><dd className="font-semibold">{b.models.length}</dd></div>
                <div><dt className="text-xs text-muted">Generations</dt><dd className="font-semibold">{gens.length}</dd></div>
                <div><dt className="text-xs text-muted">Priced</dt><dd className="font-semibold">{priced}</dd></div>
              </dl>
              <p className="mt-4 truncate text-xs text-muted">{b.models.slice(0, 5).map((m) => m.name).join(" · ")}{latest ? ` · latest ${latest}` : ""}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
