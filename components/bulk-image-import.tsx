"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "./toast";

export function BulkImageImport() {
  const [pending, setPending] = useState(false);
  const [res, setRes] = useState<{ total: number; attached: number; failed: { row: number; slug: string; error?: string }[] } | null>(null);
  const toast = useToast(); const router = useRouter();
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setPending(true); setRes(null);
      try {
        const r = await fetch("/api/admin/images/import", { method: "POST", body: new FormData(e.currentTarget) });
        const j = await r.json(); if (!j.ok) throw new Error(j.error?.message);
        setRes(j.data); toast(`${j.data.attached} of ${j.data.total} attached`, "good"); router.refresh();
      } catch (err) { toast((err as Error).message, "bad"); } finally { setPending(false); }
    }}>
      <div className="flex flex-wrap items-end gap-3">
        <div><label className="label" htmlFor="bi-file">CSV file</label><input id="bi-file" name="file" type="file" accept=".csv,text/csv" required className="input py-1.5" /></div>
        <button disabled={pending} className="btn-dark btn-sm">{pending ? "Importing…" : "Import links & images"}</button>
        <a className="link text-xs" href="/api/admin/images/template.csv">Download template (all shoes missing photos)</a>
      </div>
      {res && <div className="rounded-2xl bg-elevated p-3 text-xs"><p><b>{res.attached}</b> of {res.total} rows attached.</p>{res.failed.map((f) => <p key={f.row} className="text-bad">Row {f.row} ({f.slug}): {f.error}</p>)}</div>}
    </form>
  );
}
