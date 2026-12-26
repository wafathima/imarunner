"use client";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { api } from "./use-api";
import { useToast } from "./toast";

/**
 * Bulk selection for admin moderation lists. The server page renders the rows; this provides the
 * checkboxes, a "select all on this page" toggle, a sticky action bar and an accessible confirm dialog.
 */

type Ctx = { ids: string[]; selected: Set<string>; toggle: (id: string) => void; setAll: (on: boolean) => void };
const BulkCtx = createContext<Ctx | null>(null);
const useBulk = () => {
  const c = useContext(BulkCtx);
  if (!c) throw new Error("Bulk components must be inside <BulkProvider>");
  return c;
};

export type BulkAction = { action: string; label: string; done: string; tone?: "primary" | "danger" | "ghost"; confirm?: string; note?: boolean };

export function BulkProvider({ ids, endpoint, actions, noun, children }: { ids: string[]; endpoint: string; actions: BulkAction[]; noun: [string, string]; children: ReactNode }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const key = ids.join(",");
  // Drop selections that are no longer on the page (after a refresh).
  useEffect(() => { setSelected((s) => new Set([...s].filter((id) => ids.includes(id)))); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = useCallback((id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; }), []);
  const setAll = useCallback((on: boolean) => setSelected(on ? new Set(ids) : new Set()), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const value = useMemo(() => ({ ids, selected, toggle, setAll }), [ids, selected, toggle, setAll]);
  return (
    <BulkCtx.Provider value={value}>
      {ids.length > 0 && <SelectAll noun={noun} />}
      {children}
      <BulkBar endpoint={endpoint} actions={actions} noun={noun} />
    </BulkCtx.Provider>
  );
}

function SelectAll({ noun }: { noun: [string, string] }) {
  const { ids, selected, setAll } = useBulk();
  const all = selected.size === ids.length && ids.length > 0;
  const some = selected.size > 0 && !all;
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = some; }, [some]);
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted">
      <input ref={ref} type="checkbox" className="h-4 w-4 accent-[rgb(var(--accent))]" checked={all} onChange={(e) => setAll(e.target.checked)} />
      Select all {ids.length} {ids.length === 1 ? noun[0] : noun[1]} on this page
    </label>
  );
}

export function BulkCheckbox({ id, label }: { id: string; label: string }) {
  const { selected, toggle } = useBulk();
  return (
    <label className="inline-flex cursor-pointer items-center" title="Select for bulk action">
      <input type="checkbox" className="h-4 w-4 accent-[rgb(var(--accent))]" checked={selected.has(id)} onChange={() => toggle(id)} aria-label={`Select ${label}`} />
    </label>
  );
}

function BulkBar({ endpoint, actions, noun }: { endpoint: string; actions: BulkAction[]; noun: [string, string] }) {
  const { selected, setAll } = useBulk();
  const [pending, setPending] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<BulkAction | null>(null);
  const toast = useToast();
  const router = useRouter();
  const n = selected.size;
  const run = async (a: BulkAction, note?: string) => {
    setPending(a.action);
    try {
      const r = await api<{ updated: number; skipped: number; notFound: number }>(endpoint, { body: { ids: [...selected], action: a.action, ...(note ? { note } : {}) } });
      const extra = r.skipped ? ` (${r.skipped} already done or unavailable)` : "";
      toast(`${r.updated} ${r.updated === 1 ? noun[0] : noun[1]} ${a.done}${extra}`, "good");
      setAll(false);
      router.refresh();
    } catch (e) { toast((e as Error).message, "bad"); } finally { setPending(null); setConfirming(null); }
  };
  if (!n) return null;
  return (
    <>
      <div role="region" aria-label="Bulk actions" className="sticky bottom-4 z-30 mx-auto flex w-full max-w-3xl flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface/90 p-3 shadow-lift backdrop-blur">
        <p className="mr-auto text-sm font-semibold" aria-live="polite">{n} selected</p>
        {actions.map((a) => (
          <button key={a.action} disabled={!!pending} onClick={() => (a.confirm || a.note ? setConfirming(a) : run(a))}
            className={a.tone === "primary" ? "btn-primary btn-sm" : a.tone === "danger" ? "btn-ghost btn-sm text-bad" : "btn-ghost btn-sm"}>
            {pending === a.action ? "Working…" : a.label}
          </button>
        ))}
        <button onClick={() => setAll(false)} className="btn-ghost btn-sm">Clear</button>
      </div>
      {confirming && <ConfirmDialog action={confirming} count={n} noun={noun} busy={!!pending} onCancel={() => setConfirming(null)} onConfirm={(note) => run(confirming, note)} />}
    </>
  );
}

function ConfirmDialog({ action, count, noun, busy, onCancel, onConfirm }: { action: BulkAction; count: number; noun: [string, string]; busy: boolean; onCancel: () => void; onConfirm: (note?: string) => void }) {
  const [note, setNote] = useState("");
  const [mounted, setMounted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!mounted) return;
    const prev = document.activeElement as HTMLElement | null;
    const box = ref.current;
    box?.querySelector<HTMLElement>("textarea, button[data-confirm]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onCancel(); return; }
      if (e.key !== "Tab" || !box) return;
      const f = [...box.querySelectorAll<HTMLElement>("button, textarea, input")].filter((el) => !el.hasAttribute("disabled"));
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); prev?.focus(); };
  }, [mounted, onCancel]);
  if (!mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-[95] grid place-items-center bg-[#04111f]/60 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} className="card w-full max-w-md p-6">
        <h2 id={titleId} className="font-display text-xl font-bold">{action.label} {count} {count === 1 ? noun[0] : noun[1]}?</h2>
        {action.confirm && <p className="mt-2 text-sm text-muted">{action.confirm}</p>}
        {action.note && (
          <div className="mt-4">
            <label className="label" htmlFor={`${titleId}-note`}>Note to the authors (optional)</label>
            <textarea id={`${titleId}-note`} className="input min-h-20" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Reviews must be about your own experience with this shoe." />
            <p className="mt-1 text-right text-[11px] text-muted">{note.length}/300</p>
          </div>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onCancel} className="btn-ghost btn-sm">Cancel</button>
          <button data-confirm disabled={busy} onClick={() => onConfirm(note.trim() || undefined)} className={action.tone === "danger" ? "btn-dark btn-sm !bg-bad" : "btn-primary btn-sm"}>{busy ? "Working…" : action.label}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
