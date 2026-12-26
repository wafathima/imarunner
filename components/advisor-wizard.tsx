"use client";
import Link from "next/link";
import { useState } from "react";
import { api, useApi } from "./use-api";
import { BrandMark } from "./brand-mark";
import { CompareButton } from "./compare-tray";
import { Badge } from "./ui";
import { AnimatePresence, motion } from "motion/react";
import { Runner } from "./runner";
import { Icon } from "./icons";
import { WhereToBuyClient } from "./buy-box-client";

type Answers = Record<string, string>;
type Q = { key: string; q: string; help?: string; type: "choice" | "number" | "brand" | "text"; options?: [string, string][]; placeholder?: string };

const QUESTIONS: Q[] = [
  { key: "experience", q: "What is your running experience?", type: "choice", options: [["new", "Just starting"], ["beginner", "Under a year"], ["intermediate", "1–3 years"], ["advanced", "3+ years"], ["competitive", "I race competitively"]] },
  { key: "weeklyKm", q: "How many kilometres do you run each week?", type: "choice", options: [["5", "Under 10 km"], ["15", "10–20 km"], ["30", "20–40 km"], ["50", "40–60 km"], ["80", "60+ km"]] },
  { key: "usualDistance", q: "What is your usual running distance?", type: "choice", options: [["5k", "Up to 5 km"], ["10k", "5–10 km"], ["half", "10–21 km"], ["marathon", "21–42 km"], ["ultra", "Ultra distances"]] },
  { key: "goal", q: "What is your main running goal?", type: "choice", options: [["fitness", "General fitness"], ["daily_training", "Consistent daily training"], ["marathon_training", "Marathon training"], ["speed", "Getting faster (tempo, intervals)"], ["racing", "Race day performance"], ["trail", "Trail adventures"], ["recovery", "Easy / recovery runs"]] },
  { key: "surface", q: "Where do you usually run?", type: "choice", options: [["road", "Roads & pavements"], ["treadmill", "Treadmill"], ["track", "Track"], ["trail", "Trails & off-road"], ["mixed", "A mix of surfaces"]] },
  { key: "budgetMax", q: "What is your maximum budget?", type: "choice", options: [["3000", "Up to ₹3,000"], ["5000", "Up to ₹5,000"], ["7500", "Up to ₹7,500"], ["10000", "Up to ₹10,000"], ["15000", "Up to ₹15,000"], ["30000", "₹15,000+"]] },
  { key: "cushioning", q: "Do you prefer soft or firm cushioning?", type: "choice", options: [["soft", "Soft & plush"], ["balanced", "Balanced"], ["firm", "Firm & responsive"], ["no_preference", "No preference"]] },
  { key: "lightweight", q: "Do you prefer lightweight shoes?", type: "choice", options: [["yes", "Yes, lighter is better"], ["no", "Not important"], ["no_preference", "No preference"]] },
  { key: "preferredBrand", q: "Do you have a preferred brand?", type: "brand" },
  { key: "shoeSize", q: "What is your shoe size (UK)?", help: "Used to check size availability at retailers.", type: "choice", options: [["", "Skip"], ...["5", "6", "7", "8", "9", "10", "11", "12"].map((s) => [`UK ${s}`, `UK ${s}`] as [string, string])] },
  { key: "wideFit", q: "Do you need wide-fit shoes?", type: "choice", options: [["no", "No, standard fit"], ["yes", "Yes, I need wide fit"]] },
  { key: "support", q: "Any comfort or stability preference?", help: "Not a medical assessment — just what feels right to you.", type: "choice", options: [["neutral", "Neutral, natural feel"], ["stability", "More support / guidance"], ["no_preference", "Not sure"]] },
];

interface Result {
  id: string; slug: string; fullName: string; brandName: string; brandSlug: string; imageUrl: string | null; price: number | null; retailerCount: number; score: number; reasons: string[]; limitations: string[]; suitableFor: string[];
  spec: { weightGrams: number | null; dropMm: number | null; heelStackMm: number | null; cushioning: string | null; stability: string | null; plateType: string | null } | null;
}

export function AdvisorWizard({ brands }: { brands: { slug: string; name: string }[] }) {
  const [step, setStep] = useState(0);
  const [a, setA] = useState<Answers>({ preferredBrand: "any", shoeSize: "" });
  const [res, setRes] = useState<{ results: Result[]; narrative: string | null; candidatesConsidered: number; engine: string; disclaimer: string } | null>(null);
  const { pending, error, run } = useApi();
  const q = QUESTIONS[step];
  const submit = async (answers: Answers) => {
    const r = await run(() => api<typeof res>("/api/advisor/recommendations", { body: { answers: { ...answers, weeklyKm: Number(answers.weeklyKm), budgetMax: Number(answers.budgetMax), shoeSize: answers.shoeSize || null, preferredBrand: answers.preferredBrand === "any" ? null : answers.preferredBrand } } }));
    if (r) setRes(r);
  };
  const choose = (v: string) => {
    const next = { ...a, [q.key]: v };
    setA(next);
    if (step < QUESTIONS.length - 1) setStep(step + 1);
    else submit(next);
  };

  if (res) {
    return (
      <div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">Scored <b className="text-ink">{res.candidatesConsidered}</b> shoes in our database · engine: {res.engine}</p>
          <div className="flex gap-2"><button onClick={() => { setRes(null); setStep(0); }} className="btn-ghost btn-sm">Refine answers</button><button onClick={() => { setRes(null); setStep(0); setA({ preferredBrand: "any", shoeSize: "" }); }} className="btn-ghost btn-sm">Start over</button></div>
        </div>
        <div className="mb-6 flex flex-wrap gap-1.5">{QUESTIONS.map((x, i) => a[x.key] !== undefined && <button key={x.key} onClick={() => { setRes(null); setStep(i); }} className="chip">{x.options?.find((o) => o[0] === a[x.key])?.[1] ?? (x.key === "preferredBrand" ? brands.find((b) => b.slug === a[x.key])?.name ?? "Any brand" : a[x.key])} ✎</button>)}</div>
        {res.narrative && <div className="card mb-6 border-accent/30 p-5"><p className="eyebrow mb-2">AI summary</p><p className="text-[15px] leading-7">{res.narrative}</p><p className="mt-2 text-xs text-muted">Written by an AI model using only the ranked products below.</p></div>}
        {res.results.length ? (
          <ol className="space-y-4">
            {res.results.map((r, i) => (
              <motion.li key={r.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.09, duration: 0.55, ease: [0.2, 0.7, 0.2, 1] }} className={`card grid gap-5 p-5 md:grid-cols-[200px_1fr_auto] ${i === 0 ? "glow-border is-on shadow-glow" : ""}`}>
                <div className="relative grid place-items-center rounded-2xl bg-elevated p-3"><span className={`absolute left-3 top-3 grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${i === 0 ? "bg-gradient-to-br from-accent-bright to-accent text-white" : "bg-ink text-bg"}`}>{i + 1}</span>{i === 0 && <span className="absolute right-3 top-3"><Badge tone="accent"><Icon.Medal size={11} /> Best match</Badge></span>}<div className="h-28 w-full">{r.imageUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={r.imageUrl} alt={r.fullName} className="blend-img h-full w-full object-contain" /> : <BrandMark brand={r.brandName} model={r.fullName.replace(`${r.brandName} `, "")} size="sm" />}</div></div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">{r.brandName}</p>
                  <Link href={`/shoe/${r.slug}`} className="font-display text-xl font-bold hover:text-accent">{r.fullName}</Link>
                  <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted">
                    {r.spec?.weightGrams && <span>{r.spec.weightGrams} g</span>}{r.spec?.dropMm !== null && r.spec?.dropMm !== undefined && <span>{r.spec.dropMm} mm drop</span>}{r.spec?.cushioning && <span>{r.spec.cushioning.toLowerCase()} cushioning</span>}{r.spec?.stability && <span>{r.spec.stability.toLowerCase().replace("_", " ")}</span>}
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div><p className="text-xs font-semibold text-good">Why it matches</p><ul className="mt-1 space-y-1 text-sm">{r.reasons.map((x) => <li key={x}>✓ {x}</li>)}</ul></div>
                    <div><p className="text-xs font-semibold text-muted">Potential limitations</p><ul className="mt-1 space-y-1 text-sm text-muted">{r.limitations.length ? r.limitations.map((x) => <li key={x}>– {x}</li>) : <li>None identified from available data</li>}</ul></div>
                  </div>
                  {r.suitableFor.length > 0 && <div className="mt-3 flex flex-wrap gap-1">{r.suitableFor.map((s) => <Badge key={s}>{s}</Badge>)}</div>}
                </div>
                <div className="flex flex-row items-center justify-between gap-3 md:flex-col md:items-end">
                  <div className="text-right"><p className="text-xs text-muted">Match score</p><p className="font-display text-2xl font-bold">{r.score}</p></div>
                  <div className="text-right"><p className="font-semibold">{r.price ? `₹${r.price.toLocaleString("en-IN")}` : "No verified price"}</p><p className="text-xs text-muted">{r.retailerCount ? `${r.retailerCount} verified retailer${r.retailerCount > 1 ? "s" : ""}` : "No retailer listings yet"}</p></div>
                  <CompareButton item={{ id: r.id, name: r.fullName, slug: r.slug }} />
                </div>
                <div className="md:col-span-3"><WhereToBuyClient slug={r.slug} name={r.fullName} /></div>
              </motion.li>
            ))}
          </ol>
        ) : <div className="card p-8 text-center"><p className="font-semibold">No shoes matched every requirement.</p><p className="mt-1 text-sm text-muted">Try widening your budget or surface.</p></div>}
        <p className="mt-6 text-xs text-muted">{res.disclaimer} Sponsored placements never influence these results.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-5xl items-center gap-8 lg:grid-cols-[1fr_260px]">
    <div className="card relative overflow-hidden p-6 shadow-lift sm:p-10">
      <div aria-hidden className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-accent-bright/20 blur-3xl" />
      <div className="relative mb-6 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-elevated"><motion.div className="h-2 rounded-full bg-gradient-to-r from-accent to-accent-bright" animate={{ width: `${((step + 1) / QUESTIONS.length) * 100}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} /></div>
        <span className="text-xs font-semibold tabular-nums text-muted">{step + 1}/{QUESTIONS.length}</span>
      </div>
      <AnimatePresence mode="wait">
      <motion.div key={q.key} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }} className="relative">
      <h2 className="text-[28px] font-bold leading-tight sm:text-[36px]">{q.q}</h2>
      {q.help && <p className="mt-2 text-sm text-muted">{q.help}</p>}
      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        {q.type === "brand"
          ? [["any", "No preference"] as [string, string], ...brands.map((b) => [b.slug, b.name] as [string, string])].map(([v, l]) => <button key={v} onClick={() => choose(v)} className={`rounded-2xl border px-4 py-3 text-left text-sm font-medium transition hover:border-accent ${a[q.key] === v ? "border-accent bg-accent-soft" : "border-line"}`}>{l}</button>)
          : q.options!.map(([v, l]) => <button key={v} onClick={() => choose(v)} className={`group flex items-center justify-between rounded-2xl border px-4 py-3.5 text-left text-sm font-medium transition duration-300 hover:-translate-y-0.5 hover:border-accent-bright hover:shadow-glow ${a[q.key] === v ? "border-accent-bright bg-accent-soft" : "border-line bg-surface"}`}>{l}<Icon.Arrow size={15} className="text-muted opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" /></button>)}
      </div>
      </motion.div>
      </AnimatePresence>
      {error && <p className="mt-4 text-sm text-bad" role="alert">{error}</p>}
      <div className="relative mt-8 flex items-center justify-between">
        <button onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0 || pending} className="btn-ghost btn-sm"><Icon.Arrow size={14} className="rotate-180" /> Back</button>
        {pending && <span className="flex items-center gap-2 text-sm text-muted"><span className="h-2 w-2 animate-pulse-ring rounded-full bg-accent-bright" />Scoring every shoe…</span>}
      </div>
    </div>
    <div className="hidden flex-col items-center text-center lg:flex">
      <div className="text-ink"><Runner size={170} /></div>
      <div className="glass mt-2 rounded-2xl px-4 py-3 text-sm shadow-card"><p className="font-semibold">Pace</p><p className="text-muted">{["Let's find your shoe.", "Good — that changes a lot.", "Distance matters for cushioning.", "Now we're getting somewhere.", "Surface decides the outsole.", "No judgement on budget!", "Soft or snappy?", "Grams add up over 42 km.", "Brand loyalty is fine.", "Sizes vary by brand — noted.", "Wide feet deserve comfort.", "Last one!"][step]}</p></div>
    </div>
    </div>
  );
}
