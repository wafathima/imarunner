import { clampDesc } from "@/lib/seo";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { appUrl } from "@/lib/env";
import { QUIZZES } from "@/lib/growth";
import { recommend } from "@/lib/advisor";
import { loadCandidates } from "@/lib/advisor-service";
import { Breadcrumbs } from "@/components/ui";
import { ProductCard } from "@/components/product-card";
import { WhereToBuyClient } from "@/components/buy-box-client";
import { Reveal, Stagger } from "@/components/motion";
import { Icon } from "@/components/icons";
import { cardsWhere } from "@/lib/catalog";

type P = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return QUIZZES.map((q) => ({ slug: q.slug })); }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const q = QUIZZES.find((x) => x.slug === slug);
  return q ? { title: q.title, description: clampDesc(`${q.intro} Five real shoes ranked by our advisor, with reasons and trade-offs.`), alternates: { canonical: `/quiz/${q.slug}` } } : { title: "Not found" };
}
export const revalidate = 3600;

export default async function Quiz({ params }: P) {
  const { slug } = await params;
  const q = QUIZZES.find((x) => x.slug === slug);
  if (!q) notFound();
  const results = recommend(q.answers, await loadCandidates(), 5);
  const cards = await cardsWhere({ id: { in: results.map((r) => r.candidate.id) } }, undefined, 5);
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Shoe quizzes", href: "/quiz" }, { name: q.kicker }]} />
      <div className="relative mb-10 overflow-hidden rounded-[32px] text-white">
        <Image src={`/images/photos/${q.photo}.webp`} alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#031627]/95 via-[#031627]/70 to-transparent" />
        <div className="relative max-w-2xl p-8 sm:p-14"><p className="serif text-2xl italic text-sky-200">{q.kicker}</p><h1 className="mt-2 text-[36px] font-extrabold leading-[1.02] sm:text-[54px]">{q.title}</h1><p className="mt-4 text-white/80">{q.intro}</p></div>
      </div>
      <Reveal className="card mb-10 p-6"><h2 className="font-display text-xl font-bold">What matters</h2><ul className="mt-3 space-y-2">{q.tips.map((t) => <li key={t} className="flex gap-2 text-[15px]"><Icon.Check size={18} className="mt-0.5 shrink-0 text-accent" />{t}</li>)}</ul></Reveal>
      <h2 className="mb-4 text-2xl font-bold">Our top {results.length} picks</h2>
      <Stagger className="space-y-4">
        {results.map((r, i) => {
          const c = cards.find((x) => x.id === r.candidate.id);
          return (
            <div key={r.candidate.id} className={`card grid gap-5 p-4 sm:grid-cols-[220px_1fr] ${i === 0 ? "glow-border is-on" : ""}`}>
              {c && <ProductCard s={c} />}
              <div className="p-1">
                <p className="text-xs font-semibold text-accent">#{i + 1} · match {r.score}</p>
                <h3 className="font-display text-2xl font-bold">{r.candidate.fullName}</h3>
                <ul className="mt-3 space-y-1 text-sm">{r.reasons.map((x) => <li key={x} className="text-good">✓ {x}</li>)}{r.limitations.map((x) => <li key={x} className="text-muted">– {x}</li>)}</ul>
                <div className="mt-4"><WhereToBuyClient slug={r.candidate.slug} name={r.candidate.fullName} /></div>
              </div>
            </div>
          );
        })}
      </Stagger>
      <div className="mt-10 text-center"><Link href="/ai-shoe-advisor" className="btn-primary shine"><Icon.Sparkle size={16} /> Personalise with the full advisor</Link><p className="mt-3 text-xs text-muted">General guidance, not medical advice. If you have pain or an injury, see a qualified professional.</p></div>
    </div>
  );
}
