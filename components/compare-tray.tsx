"use client";
import Link from "next/link";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useToast } from "./toast";
import { Icon } from "./icons";

type Item = { id: string; name: string; slug: string };
const Ctx = createContext<{ items: Item[]; toggle: (i: Item) => void; has: (id: string) => boolean; clear: () => void }>({ items: [], toggle: () => undefined, has: () => false, clear: () => undefined });
export const useCompare = () => useContext(Ctx);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const toast = useToast();
  useEffect(() => { try { setItems(JSON.parse(localStorage.getItem("rs-compare") || "[]")); } catch {} }, []);
  const save = (next: Item[]) => { setItems(next); try { localStorage.setItem("rs-compare", JSON.stringify(next)); } catch {} };
  const toggle = (i: Item) => {
    if (items.some((x) => x.id === i.id)) return save(items.filter((x) => x.id !== i.id));
    if (items.length >= 4) { toast("You can compare up to 4 shoes", "bad"); return; }
    save([...items, i]);
  };
  return <Ctx.Provider value={{ items, toggle, has: (id) => items.some((x) => x.id === id), clear: () => save([]) }}>{children}<CompareTray /></Ctx.Provider>;
}

export function CompareButton({ item, className }: { item: Item; className?: string }) {
  const { toggle, has } = useCompare();
  const on = has(item.id);
  return (
    <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(item); }} aria-pressed={on} className={`chip bg-surface/95 ${on ? "chip-on" : ""} ${className ?? ""}`}>
      {on ? <Icon.Check size={13} /> : <Icon.Plus size={13} />} {on ? "Added" : "Compare"}
    </button>
  );
}

function CompareTray() {
  const { items, toggle, clear } = useCompare();
  const href = `/compare?ids=${items.map((i) => i.id).join(",")}`;
  return (
    items.length > 0 && (
    <div className="tray-in fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/90 backdrop-blur-2xl sm:inset-x-auto sm:bottom-5 sm:left-1/2 sm:-translate-x-1/2 sm:rounded-full sm:border sm:shadow-glow">
      <div className="flex items-center gap-2 overflow-x-auto px-4 py-3 no-scrollbar sm:px-3 sm:py-2">
        <span className="shrink-0 text-xs font-semibold text-muted">Compare {items.length}/4</span>
        {items.map((i) => (
          <button key={i.id} onClick={() => toggle(i)} className="chip pop-in shrink-0" aria-label={`Remove ${i.name}`}>{i.name} <Icon.X size={12} /></button>
        ))}
        <button onClick={clear} className="shrink-0 px-2 text-xs text-muted hover:text-ink">Clear</button>
        {items.length >= 2 ? <Link href={href} className="btn-primary shine btn-sm shrink-0">Compare now <Icon.Arrow size={14} /></Link> : <span className="shrink-0 text-xs text-muted">Add one more</span>}
      </div>
    </div>)
  );
}
