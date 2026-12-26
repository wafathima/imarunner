"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "../icons";

type Opt = { v: string; l: string; params: Record<string, string> };
const STEPS: { key: string; q: string; opts: Opt[] }[] = [
  { key: "where", q: "Where do you run?", opts: [
    { v: "road", l: "Roads & parks", params: { surface: "ROAD" } }, { v: "trail", l: "Trails & hills", params: { surface: "TRAIL" } },
    { v: "treadmill", l: "Treadmill", params: { surface: "TREADMILL" } }, { v: "mix", l: "A bit of everything", params: {} } ] },
  { key: "goal", q: "What are you training for?", opts: [
    { v: "start", l: "Just getting started", params: { usage: "BEGINNER" } }, { v: "daily", l: "Everyday miles", params: { usage: "DAILY" } },
    { v: "long", l: "Half / full marathon", params: { usage: "LONG_RUN" } }, { v: "fast", l: "Speed & race day", params: { usage: "RACE,TEMPO" } } ] },
  { key: "feel", q: "How should it feel?", opts: [
    { v: "soft", l: "Pillowy soft", params: { cushioning: "HIGH,MAX" } }, { v: "balanced", l: "Balanced", params: { cushioning: "BALANCED,MODERATE" } },
    { v: "support", l: "Stable & supportive", params: { stability: "STABILITY,STABLE_NEUTRAL" } }, { v: "any", l: "Surprise me", params: {} } ] },
];

export function QuickFinder() {
  const [picks, setPicks] = useState<Record<string, Opt>>({});
  const [res, setRes] = useState<{ total: number; items: { slug: string; fullName: string; brand: string }[] } | null>(null);
  const qs = useMemo(() => {
    const p = new URLSearchParams();
    for (const o of Object.values(picks)) for (const [k, v] of Object.entries(o.params)) p.set(k, p.get(k) ? `${p.get(k)},${v}` : v);
    return p.toString();
  }, [picks]);
  useEffect(() => {
    const c = new AbortController();
    fetch(`/api/search?${qs}&perPage=3`, { signal: c.signal }).then((r) => r.json()).then((j) => j.ok && setRes(j.data)).catch(() => undefined);
    return () => c.abort();
  }, [qs]);
  return (
    <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr]">
      <div className="space-y-6">
        {STEPS.map((s, si) => (
          <div key={s.key}>
            <p className="mb-2.5 flex items-center gap-2 text-sm font-semibold"><span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-[11px] text-bg">{si + 1}</span>{s.q}</p>
            <div className="flex flex-wrap gap-2">
              {s.opts.map((o) => {
                const on = picks[s.key]?.v === o.v;
                return (
                  <button key={o.v} type="button" aria-pressed={on}
                    onClick={() => setPicks((p) => { const n = { ...p }; if (on) delete n[s.key]; else n[s.key] = o; return n; })}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition duration-300 active:scale-95 ${on ? "border-accent-bright bg-accent text-white shadow-glow" : "border-line bg-surface hover:-translate-y-0.5 hover:border-accent-bright/60"}`}>
                    {on && <Icon.Check size={14} className="-ml-1 mr-1 inline" />}{o.l}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="glass relative overflow-hidden rounded-[28px] p-6 shadow-lift">
        <div aria-hidden className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent-bright/30 blur-3xl" />
        <p className="relative text-sm text-muted">Matching shoes in our database</p>
        <p key={res?.total ?? "x"} className="num-in relative font-display text-6xl font-extrabold tracking-tight">{res?.total ?? "—"}</p>
        <ul className="relative mt-4 space-y-2">
          {res?.items.map((i, idx) => (
              <li key={i.slug} className="item-in" style={{ animationDelay: `${idx * 0.05}s` }}>
                <Link href={`/shoe/${i.slug}`} className="flex items-center justify-between rounded-xl bg-surface/70 px-3 py-2.5 text-sm font-medium transition hover:bg-surface hover:text-accent">{i.fullName}<Icon.Arrow size={15} /></Link>
              </li>
            ))}
        </ul>
        <div className="relative mt-5 flex flex-wrap gap-2">
          <Link href={`/find-shoes?${qs}`} className="btn-primary shine">See all matches <Icon.Arrow size={16} /></Link>
          <Link href="/ai-shoe-advisor" className="btn-ghost">Go deeper with AI</Link>
        </div>
      </div>
    </div>
  );
}
