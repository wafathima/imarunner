import type { Metadata } from "next";
import { clampDesc, fitTitle } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { cardsWhere, publicWhere } from "@/lib/catalog";
import { formatINR, timeAgo } from "@/lib/format";
import { Breadcrumbs, Badge, EmptyState } from "@/components/ui";
import { ProductGrid } from "@/components/product-card";
import { SearchButtons } from "@/components/search-buttons";
import { Reveal } from "@/components/motion";
import { saleStatus } from "@/lib/sales";

type P = { params: Promise<{ slug: string }> };
export const revalidate = 300;
/** Pages are built on first visit, then served from cache. */
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const e = await prisma.saleEvent.findUnique({ where: { slug: (await params).slug } });
  return e ? { title: fitTitle(`${e.name}: best running shoe deals`, `${e.name}: running shoe deals`, e.name), description: clampDesc(`${e.description} Genuine price drops, what to buy and how to avoid fake discounts.`), alternates: { canonical: `/sales/${e.slug}` } } : { title: "Sale not found" };
}

export default async function Sale({ params }: P) {
  const e = await prisma.saleEvent.findUnique({ where: { slug: (await params).slug } });
  if (!e || !e.isActive) notFound();
  const retailer = e.retailerId ? await prisma.retailer.findUnique({ where: { id: e.retailerId } }) : null;
  const since = e.startsAt && e.startsAt.getTime() < Date.now() ? e.startsAt : new Date(Date.now() - 30 * 86400_000);
  const [drops, picks] = await Promise.all([
    prisma.priceHistory.findMany({ where: { genuineDrop: true, recordedAt: { gte: since }, ...(retailer ? { retailerId: retailer.id } : {}), generation: publicWhere }, include: { generation: true, retailer: true }, orderBy: { dropPct: "desc" }, take: 12 }),
    cardsWhere({ categories: { some: { category: { slug: { in: ["mid-range", "premium"] } } } } }, [{ popularityScore: "desc" }, { releaseYear: { sort: "desc", nulls: "last" } }], 8),
  ]);
  const st = saleStatus(e);
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Sales", href: "/sales" }, { name: e.name }]} />
      <div className="relative mb-10 overflow-hidden rounded-[32px] text-white">
        <Image src={`/images/photos/${e.photo ?? "road"}.webp`} alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#031627]/95 via-[#031627]/70 to-transparent" />
        <div className="relative max-w-2xl p-8 sm:p-14">
          <Badge tone={st.tone} className="bg-white/90">{st.label}</Badge>
          <h1 className="mt-4 text-[38px] font-extrabold leading-[1.02] sm:text-[56px]">{e.name}</h1>
          <p className="mt-4 text-white/80">{e.description}</p>
          {retailer && <div className="mt-6"><SearchButtons q="running shoes" only={[retailer.slug]} label="Shop running shoes in this sale:" /></div>}
        </div>
      </div>
      {e.tips && <Reveal className="card mb-10 p-6"><h2 className="font-display text-xl font-bold">How to shop it smart</h2><p className="mt-2 text-[15px] leading-relaxed text-ink/85">{e.tips}</p><p className="mt-3 text-sm text-muted">Tip: open any shoe's <b>price history</b> — a "genuine drop" on I’m a Runner means the price beat its own recent median, not just an inflated MRP.</p></Reveal>}
      <section className="mb-12">
        <h2 className="mb-4 text-2xl font-bold">Genuine price drops{retailer ? ` at ${retailer.name}` : ""}</h2>
        {drops.length ? (
          <div className="card divide-y divide-line">{drops.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div><Link href={`/shoe/${d.generation!.slug}`} className="font-semibold hover:text-accent">{d.generation!.fullName}</Link><p className="text-xs text-muted">{d.retailer.name} · {timeAgo(d.recordedAt)}</p></div><div className="flex items-center gap-3"><Badge tone="good">−{Number(d.dropPct)}% vs median</Badge><span className="font-display text-lg font-bold">{formatINR(Number(d.price))}</span><a href={`/go/${d.listingId}`} target="_blank" rel="sponsored nofollow noopener" className="btn-primary btn-sm">View</a></div></div>
          ))}</div>
        ) : <EmptyState title="No verified drops recorded yet" body="Genuine drops appear here automatically once retailer price sync is connected. Meanwhile, use the buttons above to browse the live sale." />}
      </section>
      <section><h2 className="mb-4 text-2xl font-bold">Shoes worth watching this sale</h2><ProductGrid items={picks} /></section>
    </div>
  );
}
