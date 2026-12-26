import type { Metadata } from "next";
import { clampDesc, fitTitle } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { cardInclude, publicWhere, toCard, toCompareShoe } from "@/lib/catalog";
import { buildComparison } from "@/lib/compare";
import { Breadcrumbs } from "@/components/ui";
import { ProductCard } from "@/components/product-card";
import { WhereToBuyClient } from "@/components/buy-box-client";
import { Reveal } from "@/components/motion";
import { Icon } from "@/components/icons";

type P = { params: Promise<{ pair: string }> };
async function load(pair: string) {
  const [a, b] = pair.split("-vs-");
  if (!a || !b || a === b) return null;
  const gens = await prisma.shoeGeneration.findMany({ where: { ...publicWhere, slug: { in: [a, b] } }, include: cardInclude });
  const ga = gens.find((g) => g.slug === a), gb = gens.find((g) => g.slug === b);
  return ga && gb ? [ga, gb] as const : null;
}
export const revalidate = 300;
/** Pages are built on first visit, then served from cache. */
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const r = await load((await params).pair);
  if (!r) return { title: "Comparison not found" };
  const [a, b] = r;
  const same = a.modelId === b.modelId && a.generationLabel && b.generationLabel;
  const short = same ? `${a.fullName} vs ${b.generationLabel}` : `${a.fullName} vs ${b.fullName}`;
  const tiny = same ? short : `${a.name} vs ${b.name}`;
  return { title: fitTitle(`${short}: which should you buy?`, `${short}: which to buy?`, short, `${tiny}: which to buy?`, tiny), description: clampDesc(`${a.fullName} vs ${b.fullName}: weight, stack, drop, cushioning, stability, use and price compared, with an honest verdict.`), alternates: { canonical: `/vs/${a.slug}-vs-${b.slug}` } };
}

export default async function Vs({ params }: P) {
  const r = await load((await params).pair);
  if (!r) notFound();
  const [a, b] = r;
  const cmp = buildComparison([toCompareShoe(a), toCompareShoe(b)]);
  const diffRows = cmp.rows.filter((x) => x.differs);
  const sameRows = cmp.rows.filter((x) => !x.differs && x.values[0] !== "—" && x.values[0] !== "Not enough data");
  const ld = { "@context": "https://schema.org", "@type": "ItemList", name: `${a.fullName} vs ${b.fullName}`, itemListElement: [a, b].map((g, i) => ({ "@type": "ListItem", position: i + 1, url: `${appUrl()}/shoe/${g.slug}`, name: g.fullName })) };
  const isGen = a.modelId === b.modelId;
  return (
    <div className="container-x py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <Breadcrumbs base={appUrl()} items={[{ name: "Compare", href: "/compare" }, { name: `${a.name} vs ${b.name}` }]} />
      <header className="mb-10 text-center">
        <p className="eyebrow justify-center"><span className="h-px w-6 bg-accent-bright" />{isGen ? "Generation upgrade" : "Head to head"}</p>
        <h1 className="mt-3 text-[38px] font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-[60px]">{a.name} <span className="serif font-normal italic text-accent">vs</span> {b.name}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-muted">{isGen ? `Should you buy the new ${b.name} or save with the ${a.name}? Here's exactly what changed.` : `Two of the most-searched ${a.model.brand.name === b.model.brand.name ? a.model.brand.name : ""} shoes, side by side. No universal winner — it depends on how you run.`}</p>
      </header>
      <h2 className="sr-only">The two shoes</h2>
      <div className="mx-auto grid max-w-3xl grid-cols-2 gap-4">{[a, b].map((g) => <div key={g.id} className="flex flex-col"><div className="flex-1"><ProductCard s={toCard(g)} /></div><div className="mt-3"><WhereToBuyClient slug={g.slug} name={g.fullName} /></div></div>)}</div>
      <Reveal className="mx-auto mt-12 max-w-3xl">
        <h2 className="mb-3 text-2xl font-bold">The verdict</h2>
        <ul className="card space-y-2 p-5 text-[15px]">{cmp.summary.map((s) => <li key={s} className="flex gap-2"><Icon.Check size={18} className="mt-0.5 shrink-0 text-accent" />{s}</li>)}</ul>
      </Reveal>
      <Reveal className="mx-auto mt-10 max-w-3xl">
        <h2 className="mb-3 text-2xl font-bold">Key differences</h2>
        <div className="card overflow-hidden">
          <table className="w-full text-sm"><thead><tr className="bg-elevated/60 text-left text-xs text-muted"><th className="px-4 py-2.5">Spec</th><th className="px-4 py-2.5">{a.name}</th><th className="px-4 py-2.5">{b.name}</th></tr></thead>
            <tbody>{diffRows.map((row) => <tr key={row.key} className="border-t border-line"><td className="px-4 py-3 font-medium text-muted">{row.label}</td>{row.values.map((v, i) => <td key={i} className={`px-4 py-3 ${row.highlight?.includes(i) ? "font-semibold text-good" : ""}`}>{v}</td>)}</tr>)}</tbody>
          </table>
        </div>
        {sameRows.length > 0 && <p className="mt-3 text-sm text-muted">Shared: {sameRows.map((r) => `${r.label.toLowerCase()} (${r.values[0]})`).join(" · ")}.</p>}
      </Reveal>
      <Reveal className="mx-auto mt-10 grid max-w-3xl gap-4 sm:grid-cols-2">
        {[a, b].map((g, i) => <div key={g.id} className="card p-5"><h3 className="font-display text-lg font-bold">Choose the {g.name} if…</h3><ul className="mt-2 space-y-1.5 text-sm">{cmp.pros[i].length ? cmp.pros[i].map((p) => <li key={p} className="text-good">+ {p}</li>) : <li className="text-muted">its fit and feel suit you better — try both if you can.</li>}{cmp.cons[i].map((p) => <li key={p} className="text-muted">− {p}</li>)}</ul></div>)}
      </Reveal>
      <div className="mt-10 text-center"><Link href={`/compare?slugs=${a.slug},${b.slug}`} className="btn-primary shine">Open full interactive comparison <Icon.Arrow size={16} /></Link><p className="mt-3 text-xs text-muted">Every spec is labelled with its source on each shoe page; figures we haven’t confirmed yet are shown as “Not yet verified”.</p></div>
    </div>
  );
}
