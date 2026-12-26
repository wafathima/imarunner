import type { Metadata } from "next";
import Link from "next/link";
import { appUrl } from "@/lib/env";
import { pairSlug } from "@/lib/growth";
import { vsPairs } from "@/lib/vs";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { Stagger } from "@/components/motion";
import { Icon } from "@/components/icons";

export const metadata: Metadata = { title: "Running shoe head-to-heads", description: "The most-searched running shoe comparisons, answered: Pegasus vs Novablast, Nimbus vs Glycerin, Vaporfly vs Adios Pro and more.", alternates: { canonical: "/vs" } };
export const revalidate = 3600;

export default async function VsIndex() {
  const { rivals, gensPairs } = await vsPairs();
  const Item = ({ p }: { p: { a: string; b: string; an: string; bn: string } }) => (
    <Link href={`/vs/${pairSlug(p.a, p.b)}`} className="glow-border group card flex items-center justify-between gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-lift">
      <span className="text-sm font-semibold">{p.an} <span className="serif font-normal italic text-accent">vs</span> {p.bn}</span><Icon.Arrow size={16} className="shrink-0 text-muted transition group-hover:translate-x-1 group-hover:text-accent" />
    </Link>
  );
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Head-to-heads" }]} />
      <PageHeader eyebrow="Versus" title="The comparisons runners search for." />
      <h2 className="mb-4 text-xl font-bold">Rivals</h2>
      <Stagger className="mb-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" gap={0.03}>{rivals.map((p) => <Item key={p.a + p.b} p={p} />)}</Stagger>
      <h2 className="mb-4 text-xl font-bold">Old vs new generation</h2>
      <Stagger className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" gap={0.03}>{gensPairs.map((p) => <Item key={p.a + p.b} p={p} />)}</Stagger>
    </div>
  );
}
