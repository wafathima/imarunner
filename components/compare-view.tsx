"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CompareRow } from "@/lib/compare";
import { BrandMark } from "./brand-mark";
import { api } from "./use-api";
import { useToast } from "./toast";
import { useCompare } from "./compare-tray";
import { useSession } from "./session";

interface Col { id: string; slug: string; name: string; brand: string; accent: string | null; carbon: boolean; stack: number | null; image: string | null }

export function CompareView({ cols, rows, pros, cons, summary, deltas, bestValue }: {
  cols: Col[]; rows: CompareRow[]; pros: string[][]; cons: string[][]; summary: string[];
  deltas: { id: string; name: string; weightDiffG: number | null; priceDiff: number | null }[]; bestValue: { index: number; definition: string } | null;
}) {
  const signedIn = !!useSession().user;
  const [onlyDiff, setOnlyDiff] = useState(false);
  const [highlight, setHighlight] = useState(true);
  const toast = useToast();
  const router = useRouter();
  const { clear } = useCompare();
  const groups = ["General", "Specifications", "Performance"] as const;
  const remove = (id: string) => router.push(`/compare?ids=${cols.filter((c) => c.id !== id).map((c) => c.id).join(",")}`);
  const share = async (save: boolean) => {
    try {
      const d = await api<{ shareKey: string }>("/api/compare", { body: { generationIds: cols.map((c) => c.id), save } });
      const url = `${location.origin}/compare?c=${d.shareKey}`;
      await navigator.clipboard?.writeText(url).catch(() => undefined);
      toast(save ? "Saved to your comparisons — link copied" : "Share link copied", "good");
      router.replace(`/compare?c=${d.shareKey}`);
    } catch (e) { toast((e as Error).message, "bad"); }
  };
  // Narrower columns on phones so a two-shoe comparison fits without sideways scrolling (see .cmp-grid).
  const gridCols = { gridTemplateColumns: `minmax(var(--cmp-label), 1fr) repeat(${cols.length}, minmax(var(--cmp-col), 1fr))` };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <label className="chip cursor-pointer"><input type="checkbox" className="mr-1" checked={highlight} onChange={(e) => setHighlight(e.target.checked)} />Highlight differences</label>
          <label className="chip cursor-pointer"><input type="checkbox" className="mr-1" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} />Only show differences</label>
        </div>
        <div className="flex gap-2">
          <button onClick={() => share(false)} className="btn-ghost btn-sm">↗ Share link</button>
          {signedIn ? <button onClick={() => share(true)} className="btn-dark btn-sm">Save comparison</button> : <Link href="/login?next=/compare" className="btn-dark btn-sm">Sign in to save</Link>}
          <button onClick={() => { clear(); router.push("/compare"); }} className="btn-ghost btn-sm">Start over</button>
        </div>
      </div>

      <div className="cmp-grid card overflow-x-auto">
        <div className="min-w-fit">
          {/* Header */}
          <div className="sticky top-0 z-10 grid border-b border-line bg-surface" style={gridCols}>
            <div className="sticky left-0 bg-surface p-3 text-xs font-semibold uppercase sm:p-4 tracking-wider text-muted">{cols.length} shoes</div>
            {cols.map((c, i) => (
              <div key={c.id} className="relative border-l border-line p-3 sm:p-4">
                <button onClick={() => remove(c.id)} className="absolute right-1 top-1 grid h-9 w-9 place-items-center rounded-full text-xs text-muted hover:bg-elevated" aria-label={`Remove ${c.name}`} disabled={cols.length <= 2}>✕</button>
                {/* On phones the text brand mark would just repeat the name below it, so only a real photo is shown there. */}
                <div className={`mx-auto h-16 sm:h-24 ${c.image ? "" : "hidden sm:block"}`}>{c.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.image} alt={c.name} className="blend-img h-full w-full object-contain" /> : <BrandMark brand={c.brand} model={c.name.replace(`${c.brand} `, "")} size="sm" />}</div>
                <p className="mt-2 pr-6 text-[11px] font-semibold uppercase tracking-wider text-muted">{c.brand}</p>
                <Link href={`/shoe/${c.slug}`} className="font-display text-sm font-semibold leading-tight hover:text-accent sm:text-base">{c.name}</Link>
                {bestValue?.index === i && <p className="mt-1.5 inline-block rounded-full bg-good/10 px-2 py-0.5 text-[11px] font-semibold text-good" title={bestValue.definition}>Lowest verified price</p>}
              </div>
            ))}
          </div>
          {groups.map((g) => {
            const rs = rows.filter((r) => r.group === g && (!onlyDiff || r.differs));
            if (!rs.length) return null;
            return (
              <div key={g}>
                <div className="sticky left-0 bg-elevated/60 px-4 py-2 text-xs font-bold uppercase tracking-wider">{g}</div>
                {rs.map((r) => (
                  <div key={r.key} className={`grid border-b border-line/70 text-[13px] sm:text-sm ${highlight && r.differs ? "bg-accent-soft/40" : ""}`} style={gridCols}>
                    <div className="sticky left-0 bg-surface/95 px-3 py-3 font-medium text-muted backdrop-blur sm:px-4">{r.label}{highlight && r.differs && <span className="ml-1 text-accent" title="Values differ">•</span>}</div>
                    {r.values.map((v, i) => (
                      <div key={i} className={`border-l border-line/70 px-3 py-3 sm:px-4 ${r.highlight?.includes(i) ? "font-semibold text-good" : ""}`}>
                        {v}{r.highlight?.includes(i) && <span className="ml-1 text-[10px] font-semibold uppercase">· {r.highlightLabel}</span>}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            );
          })}
          <div className="sticky left-0 bg-elevated/60 px-4 py-2 text-xs font-bold uppercase tracking-wider">Advantages & trade-offs</div>
          <div className="grid text-[13px] sm:text-sm" style={gridCols}>
            <div className="sticky left-0 bg-surface/95 px-3 py-3 font-medium text-muted sm:px-4">Pros / cons</div>
            {cols.map((c, i) => (
              <div key={c.id} className="space-y-1.5 border-l border-line/70 px-3 py-3 sm:px-4">
                {pros[i].map((p) => <p key={p} className="text-good">+ {p}</p>)}
                {cons[i].map((p) => <p key={p} className="text-muted">− {p}</p>)}
                {!pros[i].length && !cons[i].length && <p className="text-muted">—</p>}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-5">
          <h2 className="font-display text-lg font-semibold">Comparison summary</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm">{summary.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
        <div className="card p-5">
          <h2 className="font-display text-lg font-semibold">Differences vs {cols[0].name}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {deltas.map((d) => (
              <li key={d.id} className="flex justify-between gap-2"><span className="truncate">{d.name}</span>
                <span className="shrink-0 text-muted">{d.weightDiffG !== null ? `${d.weightDiffG > 0 ? "+" : ""}${d.weightDiffG} g` : "weight n/a"} · {d.priceDiff !== null ? `${d.priceDiff > 0 ? "+" : "−"}₹${Math.abs(d.priceDiff).toLocaleString("en-IN")}` : "price n/a"}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function ComparePicker({ selected }: { selected: { id: string; name: string }[] }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<{ id: string; fullName: string; slug: string }[]>([]);
  const router = useRouter();
  const search = async (v: string) => {
    setQ(v);
    if (v.trim().length < 2) return setResults([]);
    try { const d = await api<{ items: { id: string; fullName: string; slug: string }[] }>(`/api/search?q=${encodeURIComponent(v)}&perPage=8`); setResults(d.items); } catch { setResults([]); }
  };
  const add = (id: string) => router.push(`/compare?ids=${[...selected.map((s) => s.id), id].slice(0, 4).join(",")}`);
  return (
    <div className="card p-5">
      <label htmlFor="cmp-q" className="label">Add a shoe ({selected.length}/4)</label>
      <input id="cmp-q" value={q} onChange={(e) => search(e.target.value)} placeholder="Search e.g. Novablast 5" className="input" />
      {results.length > 0 && (
        <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
          {results.filter((r) => !selected.some((s) => s.id === r.id)).map((r) => <li key={r.id}><button onClick={() => add(r.id)} disabled={selected.length >= 4} className="flex w-full justify-between px-3 py-2.5 text-left text-sm hover:bg-elevated"><span>{r.fullName}</span><span className="text-accent">+ Add</span></button></li>)}
        </ul>
      )}
    </div>
  );
}
