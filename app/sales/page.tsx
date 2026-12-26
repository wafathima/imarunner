import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { saleStatus } from "@/lib/sales";
import { Breadcrumbs, PageHeader, Badge } from "@/components/ui";
import { Stagger } from "@/components/motion";
import { Icon } from "@/components/icons";

export const metadata: Metadata = { title: "Running shoe sales in India: Big Billion Days", description: "Guides to every major Indian sale for running shoes: what to buy, how to spot genuine discounts, and live price drops.", alternates: { canonical: "/sales" } };
export const revalidate = 600;

export default async function Sales() {
  const events = await prisma.saleEvent.findMany({ where: { isActive: true }, orderBy: [{ startsAt: { sort: "asc", nulls: "last" } }, { name: "asc" }] });
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Sales" }]} />
      <PageHeader eyebrow="Sale season" title="Every big sale, decoded." subtitle="How to shop India's biggest sales for running shoes — and how to tell a genuine price drop from an inflated MRP." />
      <Stagger className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {events.map((e) => {
          const st = saleStatus(e);
          return (
            <Link key={e.id} href={`/sales/${e.slug}`} className="group card block overflow-hidden transition duration-500 hover:-translate-y-1 hover:shadow-lift">
              <div className="relative aspect-[16/9] overflow-hidden"><Image src={`/images/photos/${e.photo ?? "road"}.webp`} alt="" fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover transition duration-[1.2s] group-hover:scale-110" /><div className="absolute inset-0 bg-gradient-to-t from-[#031627]/80 to-transparent" /><span className="absolute left-4 top-4"><Badge tone={st.tone} className="bg-white/90">{st.label}</Badge></span><p className="absolute bottom-4 left-4 right-4 font-display text-2xl font-bold text-white">{e.name}</p></div>
              <div className="p-5"><p className="line-clamp-2 text-sm text-muted">{e.description}</p><span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-accent">Shopping guide <Icon.Arrow size={14} className="transition group-hover:translate-x-1" /></span></div>
            </Link>
          );
        })}
      </Stagger>
    </div>
  );
}
