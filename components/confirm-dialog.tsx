"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type ConfirmOptions = { title: string; body?: React.ReactNode; confirmLabel?: string; cancelLabel?: string; destructive?: boolean };

/**
 * Branded, accessible confirmation (role=alertdialog). Portals to <body> so no ancestor transform can trap it,
 * traps focus, Esc or a click outside cancels, and focus returns to the trigger. Focus starts on Cancel,
 * so a stray Enter never confirms a destructive action.
 */
export function ConfirmDialog({ title, body, confirmLabel = "Confirm", cancelLabel = "Cancel", destructive = false, onConfirm, onCancel }: ConfirmOptions & { onConfirm: () => void; onCancel: () => void }) {
  const [mounted, setMounted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!mounted) return;
    const prev = document.activeElement as HTMLElement | null;
    const box = ref.current;
    box?.querySelector<HTMLElement>("[data-cancel]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onCancel(); return; }
      if (e.key !== "Tab" || !box) return;
      const els = Array.from(box.querySelectorAll<HTMLElement>("button:not([disabled])"));
      if (!els.length) return;
      const first = els[0], last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; prev?.focus(); };
  }, [mounted, onCancel]);
  if (!mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] grid place-items-center bg-[#04111f]/60 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div ref={ref} role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby={body ? "confirm-body" : undefined} className="card w-full max-w-sm p-5 shadow-lift sm:p-6">
        <div className="flex items-start gap-3">
          {destructive && (
            <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-bad/10 text-bad">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" /></svg>
            </span>
          )}
          <div className="min-w-0">
            <h2 id="confirm-title" className="font-display text-lg font-bold leading-snug">{title}</h2>
            {body && <div id="confirm-body" className="mt-1.5 text-sm text-muted">{body}</div>}
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" data-cancel onClick={onCancel} className="btn-ghost btn-sm">{cancelLabel}</button>
          <button type="button" onClick={onConfirm} className={destructive ? "btn btn-sm bg-[#dc2626] text-white hover:bg-[#b91c1c]" : "btn-primary btn-sm"}>{confirmLabel}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Promise-based helper: `const [dialog, confirm] = useConfirm(); if (await confirm({...})) …; return <>{dialog}…</>`. */
export function useConfirm(): [React.ReactNode, (o: ConfirmOptions) => Promise<boolean>] {
  const [state, setState] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const ask = useCallback((o: ConfirmOptions) => new Promise<boolean>((resolve) => setState({ ...o, resolve })), []);
  const close = useCallback((v: boolean) => { setState((s) => { s?.resolve(v); return null; }); }, []);
  const onCancel = useCallback(() => close(false), [close]);
  const onConfirm = useCallback(() => close(true), [close]);
  const dialog = state ? <ConfirmDialog {...state} onConfirm={onConfirm} onCancel={onCancel} /> : null;
  return [dialog, ask];
}
