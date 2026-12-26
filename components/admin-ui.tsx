"use client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { api, useApi } from "./use-api";
import { useToast } from "./toast";
import { Modal } from "./modal";

/** Button that calls an admin API endpoint, then refreshes server data. */
export function ActionButton({ url, method = "POST", body = {}, label, confirm, className = "btn-ghost btn-sm", done }: { url: string; method?: string; body?: unknown; label: ReactNode; confirm?: string; className?: string; done?: string }) {
  const [pending, setPending] = useState(false);
  const toast = useToast();
  const router = useRouter();
  return (
    <button disabled={pending} className={className} onClick={async () => {
      if (confirm && !window.confirm(confirm)) return;
      setPending(true);
      try { await api(url, { method, body }); toast(done ?? "Done", "good"); router.refresh(); } catch (e) { toast((e as Error).message, "bad"); } finally { setPending(false); }
    }}>{pending ? "Working…" : label}</button>
  );
}

export type Field =
  | { name: string; label: string; type: "text" | "number" | "url" | "email" | "date" | "datetime-local" | "password"; required?: boolean; placeholder?: string; help?: string; step?: string }
  | { name: string; label: string; type: "textarea" | "json" | "markdown"; required?: boolean; rows?: number; help?: string; placeholder?: string }
  | { name: string; label: string; type: "select"; options: [string, string][]; required?: boolean; help?: string }
  | { name: string; label: string; type: "multiselect"; options: [string, string][]; help?: string }
  | { name: string; label: string; type: "checkbox"; help?: string };

function coerce(fields: Field[], values: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const v = values[f.name];
    if (f.type === "number") out[f.name] = v === "" || v === undefined || v === null ? null : Number(v);
    else if (f.type === "json") { try { out[f.name] = v ? JSON.parse(String(v)) : {}; } catch { throw new Error(`${f.label} must be valid JSON`); } }
    else if (f.type === "checkbox") out[f.name] = !!v;
    else if (f.type === "multiselect") out[f.name] = (v as string[]) ?? [];
    else out[f.name] = v === "" ? null : v;
  }
  return out;
}

/** Generic admin form driven by field definitions. */
export function AdminForm({ fields, initial = {}, url, method = "POST", submitLabel = "Save", onDone, extra, redirectTo, columns = 2 }: { fields: Field[]; initial?: Record<string, unknown>; url: string; method?: string; submitLabel?: string; onDone?: () => void; extra?: Record<string, unknown>; redirectTo?: string; columns?: 1 | 2 }) {
  const [values, setValues] = useState<Record<string, unknown>>(() => Object.fromEntries(fields.map((f) => [f.name, f.type === "json" ? JSON.stringify(initial[f.name] ?? {}, null, 2) : initial[f.name] ?? (f.type === "checkbox" ? false : f.type === "multiselect" ? [] : "")])));
  const { pending, error, run, setError } = useApi();
  const toast = useToast();
  const router = useRouter();
  const set = (k: string, v: unknown) => setValues((s) => ({ ...s, [k]: v }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    let body: Record<string, unknown>;
    try { body = { ...coerce(fields, values), ...(extra ?? {}) }; } catch (err) { setError((err as Error).message); return; }
    const r = await run(() => api<{ id?: string }>(url, { method, body }));
    if (r !== undefined) { toast("Saved", "good"); onDone?.(); if (redirectTo) router.push(redirectTo.replace(":id", r?.id ?? "")); router.refresh(); }
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className={`grid gap-4 ${columns === 2 ? "sm:grid-cols-2" : ""}`}>
        {fields.map((f) => {
          const id = `f-${f.name}`;
          const wide = ["textarea", "json", "markdown", "multiselect"].includes(f.type);
          return (
            <div key={f.name} className={wide ? "sm:col-span-2" : ""}>
              {f.type === "checkbox" ? (
                <label className="flex items-center gap-2 pt-6 text-sm"><input id={id} type="checkbox" checked={!!values[f.name]} onChange={(e) => set(f.name, e.target.checked)} />{f.label}</label>
              ) : (
                <>
                  <label className="label" htmlFor={id}>{f.label}{"required" in f && f.required ? " *" : ""}</label>
                  {f.type === "select" ? (
                    <select id={id} className="input" required={f.required} value={String(values[f.name] ?? "")} onChange={(e) => set(f.name, e.target.value)}><option value="">—</option>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                  ) : f.type === "multiselect" ? (
                    <div className="flex flex-wrap gap-1.5">{f.options.map(([v, l]) => { const arr = (values[f.name] as string[]) ?? []; const on = arr.includes(v); return <button type="button" key={v} aria-pressed={on} onClick={() => set(f.name, on ? arr.filter((x) => x !== v) : [...arr, v])} className={`chip ${on ? "chip-on" : ""}`}>{l}</button>; })}</div>
                  ) : f.type === "textarea" || f.type === "json" || f.type === "markdown" ? (
                    <textarea id={id} className={`input ${f.type !== "textarea" ? "font-mono text-xs" : ""}`} rows={f.rows ?? (f.type === "markdown" ? 18 : 4)} required={f.required} placeholder={f.placeholder} value={String(values[f.name] ?? "")} onChange={(e) => set(f.name, e.target.value)} />
                  ) : (
                    <input id={id} className="input" type={f.type} step={"step" in f ? f.step : undefined} required={f.required} placeholder={"placeholder" in f ? f.placeholder : undefined} value={String(values[f.name] ?? "")} onChange={(e) => set(f.name, e.target.value)} />
                  )}
                </>
              )}
              {f.help && <p className="mt-1 text-xs text-muted">{f.help}</p>}
            </div>
          );
        })}
      </div>
      {error && <p className="text-sm text-bad" role="alert">{error}</p>}
      <button disabled={pending} className="btn-dark">{pending ? "Saving…" : submitLabel}</button>
    </form>
  );
}

export function ModalForm({ title, trigger, triggerClass = "btn-dark btn-sm", ...props }: Parameters<typeof AdminForm>[0] & { title: string; trigger: ReactNode; triggerClass?: string }) {
  const [open, setOpen] = useState(false);
  return (<><button className={triggerClass} onClick={() => setOpen(true)}>{trigger}</button><Modal open={open} onClose={() => setOpen(false)} title={title} wide><AdminForm {...props} onDone={() => setOpen(false)} /></Modal></>);
}

export function ApprovalActions({ id, allowEdit, generations }: { id: string; allowEdit?: boolean; generations?: [string, string][] }) {
  const [note, setNote] = useState("");
  const [genId, setGenId] = useState("");
  const toast = useToast();
  const router = useRouter();
  const { pending, run } = useApi();
  const act = async (decision: "APPROVE" | "REJECT") => {
    const r = await run(() => api(`/api/admin/approvals/${id}`, { body: { decision, note: note || undefined, overrides: genId ? { generationId: genId } : undefined } }));
    if (r !== undefined) { toast(decision === "APPROVE" ? "Approved" : "Rejected", "good"); router.refresh(); } else toast("Failed", "bad");
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {allowEdit && generations && <select className="input w-auto py-1.5 text-xs" value={genId} onChange={(e) => setGenId(e.target.value)} aria-label="Match to generation"><option value="">Proposed match</option>{generations.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}
      <input className="input w-48 py-1.5 text-xs" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Review note" />
      <button disabled={pending} onClick={() => act("REJECT")} className="btn-ghost btn-sm text-bad">Reject</button>
      <button disabled={pending} onClick={() => act("APPROVE")} className="btn-primary btn-sm">Approve</button>
    </div>
  );
}
