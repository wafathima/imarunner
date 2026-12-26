"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./icons";

type Sugg = { shoes: { slug: string; name: string; brand: string; year: number | null; price: number | null }[]; brands: { slug: string; name: string }[]; categories: { slug: string; name: string }[]; priceMax: number | null };
type Opt = { href: string; label: string; meta?: string; kind: string };

export function SearchBox({ size = "md", placeholder = "Search shoes, brands, generations…", autoFocus }: { size?: "md" | "lg"; placeholder?: string; autoFocus?: boolean }) {
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState<Opt[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const router = useRouter();
  const id = useId();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    clearTimeout(timer.current);
    if (q.trim().length < 2) { setOpts([]); return; }
    timer.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(q)}`);
        const j = await res.json();
        const d = j.data as Sugg;
        const o: Opt[] = [
          ...d.shoes.map((s) => ({ href: `/shoe/${s.slug}`, label: s.name, meta: [s.year, s.price ? `₹${s.price.toLocaleString("en-IN")}` : null].filter(Boolean).join(" · "), kind: "Shoe" })),
          ...d.brands.map((b) => ({ href: `/brands/${b.slug}`, label: b.name, kind: "Brand" })),
          ...d.categories.map((c) => ({ href: `/category/${c.slug}`, label: c.name, kind: "Category" })),
        ];
        if (d.priceMax) o.push({ href: `/running-shoes?priceMax=${d.priceMax}`, label: `Shoes under ₹${d.priceMax.toLocaleString("en-IN")}`, kind: "Price" });
        setOpts(o); setActive(-1); setOpen(true);
      } catch { setOpts([]); }
    }, 160);
  }, [q]);

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (active >= 0 && opts[active]) router.push(opts[active].href);
    else if (q.trim()) router.push(`/running-shoes?q=${encodeURIComponent(q.trim())}`);
    setOpen(false);
  };
  const lg = size === "lg";
  return (
    <form onSubmit={submit} role="search" className="relative w-full">
      <div className={`flex items-center gap-2 rounded-full border border-line bg-surface shadow-card transition duration-300 focus-within:border-accent-bright focus-within:shadow-glow focus-within:ring-4 focus-within:ring-accent-bright/15 ${lg ? "p-1.5 pl-5" : "p-1 pl-4"}`}>
        <Icon.Search size={lg ? 20 : 16} className="shrink-0 text-accent" />
        <input
          value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => opts.length && setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, opts.length - 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); } else if (e.key === "Escape") setOpen(false); }}
          placeholder={placeholder} autoFocus={autoFocus} aria-label="Search running shoes" role="combobox" aria-expanded={open} aria-controls={id} aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
          className={`min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted ${lg ? "py-2.5 text-base" : "py-1.5 text-sm"}`}
        />
        <button type="submit" className={`btn-primary shine ${lg ? "px-6" : "btn-sm"}`}>Search</button>
      </div>
      {open && opts.length > 0 && (
        <ul id={id} role="listbox" className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 animate-page overflow-auto rounded-2xl border border-line bg-surface/95 p-1.5 shadow-lift backdrop-blur-xl">
          {opts.map((o, i) => (
            <li key={o.href + i} id={`${id}-${i}`} role="option" aria-selected={i === active}>
              <button type="button" onMouseDown={() => router.push(o.href)} className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm ${i === active ? "bg-elevated" : "hover:bg-elevated"}`}>
                <span className="truncate font-medium">{o.label}</span>
                <span className="shrink-0 text-xs text-muted">{o.meta ? `${o.meta} · ` : ""}{o.kind}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
