"use client";
import { useState } from "react";
import type { ShoeCardData } from "@/lib/catalog";
import { ProductCard } from "./product-card";

/** Adds the next page of shoes below the grid without a page reload. The numbered pagination stays for crawlers and no-JS. */
export function LoadMoreShoes({ query, page, pages, perPage, total, cols = 3 }: { query: string; page: number; pages: number; perPage: number; total: number; cols?: 3 | 4 }) {
  const [items, setItems] = useState<ShoeCardData[]>([]);
  const [next, setNext] = useState(page + 1);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const shown = Math.min(total, page * perPage + items.length);
  const left = total - shown;
  async function load() {
    setState("loading");
    try {
      const r = await fetch(`/api/products?${query}${query ? "&" : ""}page=${next}&perPage=${perPage}`);
      const j = await r.json();
      if (!j.ok) throw new Error();
      setItems((x) => [...x, ...j.data.items]); setNext((n) => n + 1); setState("idle");
    } catch { setState("error"); }
  }
  if (page >= pages) return null;
  return (
    <>
      {items.length > 0 && (
        <div className={`mt-3 grid grid-cols-2 gap-3 sm:mt-5 sm:gap-5 ${cols === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
          {items.map((s) => <div key={s.id} className="animate-[page-in_.5s_cubic-bezier(.2,.7,.2,1)_both]"><ProductCard s={s} sizes={cols === 4 ? "(min-width:1024px) 23vw, 46vw" : "(min-width:1024px) 30vw, 46vw"} /></div>)}
        </div>
      )}
      <div className="mt-8 flex flex-col items-center gap-2">
        <p className="text-xs text-muted" aria-live="polite">Showing {shown} of {total} shoes</p>
        <div className="h-1 w-48 overflow-hidden rounded-full bg-elevated" aria-hidden><div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${(shown / total) * 100}%` }} /></div>
        {left > 0 && next <= pages && (
          <button type="button" onClick={load} disabled={state === "loading"} className="btn-primary mt-2 min-w-56">
            {state === "loading" ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden /> Loading…</> : `Show ${Math.min(perPage, left)} more shoes`}
          </button>
        )}
        {state === "error" && <p className="text-sm text-bad" role="alert">Couldn't load more shoes. Check your connection and try again.</p>}
      </div>
    </>
  );
}
