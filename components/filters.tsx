"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { Icon } from "./icons";

export interface FacetOption { value: string; label: string; count?: number }
export interface FilterConfig {
  brands: FacetOption[];
  categories: FacetOption[];
  cushioning: FacetOption[];
  stability: FacetOption[];
  retailers: FacetOption[];
  advanced?: boolean;
}

const SURFACES = [["ROAD", "Road"], ["TRAIL", "Trail"], ["TREADMILL", "Treadmill"], ["TRACK", "Track"], ["MIXED", "Mixed"]];
const WIDTHS = [["WIDE", "Wide"], ["EXTRA_WIDE", "Extra wide"], ["NARROW", "Narrow"]];
const DISTANCES = [["short", "Short / speed"], ["medium", "Everyday"], ["long", "Long distance"], ["race", "Race day"]];

export function useQueryState() {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const set = (updates: Record<string, string | string[] | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v === "" || (Array.isArray(v) && !v.length)) next.delete(k);
      else next.set(k, Array.isArray(v) ? v.join(",") : v);
    }
    next.delete("page");
    start(() => router.push(`${path}?${next.toString()}`, { scroll: false }));
  };
  const list = (k: string) => (sp.get(k) ?? "").split(",").filter(Boolean);
  return { sp, set, list, pending, clear: () => start(() => router.push(path)) };
}

function Group({ title, children, open = true }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group border-b border-line py-4">
      <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold">{title}<Icon.Plus size={16} className="text-muted transition duration-300 group-open:rotate-45 group-open:text-accent" /></summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

function Checks({ k, options }: { k: string; options: FacetOption[] }) {
  const { list, set } = useQueryState();
  const sel = list(k);
  return (
    <ul className="max-h-56 space-y-1 overflow-y-auto pr-1">
      {options.map((o) => (
        <li key={o.value}>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-2 text-sm hover:bg-elevated lg:py-1">
            <input type="checkbox" className="h-4 w-4 accent-[rgb(var(--accent))]" checked={sel.includes(o.value)} onChange={() => set({ [k]: sel.includes(o.value) ? sel.filter((x) => x !== o.value) : [...sel, o.value] })} />
            <span className="flex-1">{o.label}</span>
            {o.count !== undefined && <span className="text-xs text-muted">{o.count}</span>}
          </label>
        </li>
      ))}
    </ul>
  );
}

function Chips({ k, options }: { k: string; options: string[][] }) {
  const { list, set } = useQueryState();
  const sel = list(k);
  return <div className="flex flex-wrap gap-1.5">{options.map(([v, l]) => <button key={v} type="button" aria-pressed={sel.includes(v)} onClick={() => set({ [k]: sel.includes(v) ? sel.filter((x) => x !== v) : [...sel, v] })} className={`chip ${sel.includes(v) ? "chip-on" : ""}`}>{l}</button>)}</div>;
}

function Range({ kMin, kMax, unit, placeholderMin, placeholderMax }: { kMin: string; kMax: string; unit: string; placeholderMin: string; placeholderMax: string }) {
  const { sp, set } = useQueryState();
  const [a, setA] = useState(sp.get(kMin) ?? "");
  const [b, setB] = useState(sp.get(kMax) ?? "");
  return (
    <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); set({ [kMin]: a, [kMax]: b }); }}>
      <input inputMode="numeric" value={a} onChange={(e) => setA(e.target.value.replace(/[^\d.]/g, ""))} placeholder={placeholderMin} className="input py-1.5" aria-label={`Minimum ${unit}`} />
      <span className="text-muted">–</span>
      <input inputMode="numeric" value={b} onChange={(e) => setB(e.target.value.replace(/[^\d.]/g, ""))} placeholder={placeholderMax} className="input py-1.5" aria-label={`Maximum ${unit}`} />
      <button className="btn-ghost btn-sm">Go</button>
    </form>
  );
}

function Toggle({ k, label }: { k: string; label: string }) {
  const { sp, set } = useQueryState();
  const on = sp.get(k) === "1";
  return <label className="flex cursor-pointer items-center justify-between py-2 text-sm lg:py-1">{label}<input type="checkbox" className="h-4 w-4 accent-[rgb(var(--accent))]" checked={on} onChange={() => set({ [k]: on ? null : "1" })} /></label>;
}

export function FilterPanel({ config }: { config: FilterConfig }) {
  const { clear, sp, set, pending } = useQueryState();
  const active = [...sp.keys()].filter((k) => !["sort", "page", "q"].includes(k)).length;
  return (
    <div aria-busy={pending}>
      <div className="flex items-center justify-between pb-2">
        <p className="font-display text-lg font-semibold">Filters</p>
        {active > 0 && <button onClick={clear} className="text-xs font-semibold text-accent">Clear all ({active})</button>}
      </div>
      <Group title="Brand"><Checks k="brand" options={config.brands} /></Group>
      <Group title="Price (verified)"><Range kMin="priceMin" kMax="priceMax" unit="price" placeholderMin="₹ min" placeholderMax="₹ max" /><p className="mt-2 text-xs text-muted">Price filters include only shoes with a verified current price.</p></Group>
      <Group title="Running category"><Checks k="category" options={config.categories} /></Group>
      <Group title="Running surface"><Chips k="surface" options={SURFACES} /></Group>
      <Group title="Cushioning"><Checks k="cushioning" options={config.cushioning} /></Group>
      <Group title="Stability / pronation guidance"><Checks k="stability" options={config.stability} /></Group>
      <Group title="Running distance" open={!!config.advanced}>
        <div className="flex flex-wrap gap-1.5">{DISTANCES.map(([v, l]) => <button key={v} type="button" aria-pressed={sp.get("distance") === v} onClick={() => set({ distance: sp.get("distance") === v ? null : v })} className={`chip ${sp.get("distance") === v ? "chip-on" : ""}`}>{l}</button>)}</div>
      </Group>
      <Group title="Gender" open={!!config.advanced}>
        <div className="flex gap-1.5">{[["MEN", "Men"], ["WOMEN", "Women"]].map(([v, l]) => <button key={v} type="button" aria-pressed={sp.get("gender") === v} onClick={() => set({ gender: sp.get("gender") === v ? null : v })} className={`chip ${sp.get("gender") === v ? "chip-on" : ""}`}>{l}</button>)}</div>
      </Group>
      <Group title="Weight, drop & stack" open={!!config.advanced}>
        <p className="label">Max weight (g)</p>
        <Range kMin="weightMin" kMax="weightMax" unit="weight" placeholderMin="—" placeholderMax="e.g. 250" />
        <p className="label mt-3">Heel-to-toe drop (mm)</p>
        <Range kMin="dropMin" kMax="dropMax" unit="drop" placeholderMin="0" placeholderMax="12" />
        <p className="label mt-3">Heel stack (mm)</p>
        <Range kMin="stackMin" kMax="stackMax" unit="stack" placeholderMin="20" placeholderMax="45" />
        <p className="mt-2 text-xs text-muted">Shoes without a recorded value are excluded when a range is set.</p>
      </Group>
      <Group title="Fit & features" open={!!config.advanced}>
        <Chips k="width" options={WIDTHS} />
        <div className="mt-3 space-y-1"><Toggle k="carbon" label="Carbon plate" /><Toggle k="waterproof" label="Waterproof" /><Toggle k="verifiedPrice" label="Has verified price" /></div>
        <p className="label mt-3">Size (UK, in stock)</p>
        <div className="flex flex-wrap gap-1.5">{["6", "7", "8", "9", "10", "11", "12"].map((s) => <button key={s} type="button" aria-pressed={sp.get("size") === `UK ${s}`} onClick={() => set({ size: sp.get("size") === `UK ${s}` ? null : `UK ${s}` })} className={`chip ${sp.get("size") === `UK ${s}` ? "chip-on" : ""}`}>{s}</button>)}</div>
      </Group>
      <Group title="User rating" open={!!config.advanced}>
        <div className="flex gap-1.5">{["3", "3.5", "4", "4.5"].map((r) => <button key={r} type="button" aria-pressed={sp.get("ratingMin") === r} onClick={() => set({ ratingMin: sp.get("ratingMin") === r ? null : r })} className={`chip ${sp.get("ratingMin") === r ? "chip-on" : ""}`}>{r}★+</button>)}</div>
      </Group>
      <Group title="Retailer availability" open={!!config.advanced}><Checks k="retailer" options={config.retailers} /></Group>
    </div>
  );
}

export function MobileFilters({ config, total }: { config: FilterConfig; total: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-ghost btn-sm lg:hidden"><Icon.Filter size={14} /> Filters</button>
      {open && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-bg lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="flex-1 overflow-y-auto px-4 pt-4"><FilterPanel config={config} /></div>
          <div className="border-t border-line p-4"><button onClick={() => setOpen(false)} className="btn-dark w-full">Show {total} shoes</button></div>
        </div>
      )}
    </>
  );
}

export function SortSelect({ options, value }: { options: readonly (readonly [string, string])[]; value: string }) {
  const { set } = useQueryState();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="hidden text-muted sm:inline">Sort</span>
      <select aria-label="Sort shoes by" value={value} onChange={(e) => set({ sort: e.target.value })} className="input w-auto py-1.5">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

export function ActiveFilterChips({ labels }: { labels: Record<string, Record<string, string>> }) {
  const { sp, set, list } = useQueryState();
  const chips: { k: string; v: string; text: string }[] = [];
  for (const k of ["brand", "category", "cushioning", "stability", "surface", "width", "retailer"]) for (const v of list(k)) chips.push({ k, v, text: labels[k]?.[v] ?? v });
  for (const [k, l] of [["priceMin", "Min ₹"], ["priceMax", "Max ₹"], ["weightMax", "≤ g"], ["dropMin", "Drop ≥"], ["dropMax", "Drop ≤"], ["stackMin", "Stack ≥"], ["stackMax", "Stack ≤"], ["size", ""], ["gender", ""], ["distance", ""], ["ratingMin", "★ ≥"]] as const) {
    const v = sp.get(k); if (v) chips.push({ k, v, text: `${l} ${v}`.trim() });
  }
  for (const [k, l] of [["carbon", "Carbon plate"], ["waterproof", "Waterproof"], ["verifiedPrice", "Verified price"]]) if (sp.get(k)) chips.push({ k, v: "1", text: l });
  if (!chips.length) return null;
  return (
    <div className="mb-5 flex flex-wrap gap-1.5">
      {chips.map((c) => (
        <button key={c.k + c.v} onClick={() => set({ [c.k]: ["brand", "category", "cushioning", "stability", "surface", "width", "retailer"].includes(c.k) ? list(c.k).filter((x) => x !== c.v) : null })} className="chip chip-on">{c.text} <Icon.X size={12} /><span className="sr-only">Remove filter</span></button>
      ))}
    </div>
  );
}
