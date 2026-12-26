"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "./toast";

export function ImportForm({ retailers }: { retailers: [string, string][] }) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const toast = useToast();
  const router = useRouter();
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault();
      setPending(true); setResult(null);
      const fd = new FormData(e.currentTarget);
      try {
        const res = await fetch("/api/admin/import", { method: "POST", body: fd });
        const j = await res.json();
        if (!j.ok) throw new Error(j.error?.message ?? "Import failed");
        const s = j.data.stats;
        setResult(`${j.data.mapped}/${j.data.rows} rows mapped · created ${s.created} · updated ${s.updated} · queued ${s.queued} · invalid ${s.invalid} · skipped ${s.skipped} · errors ${s.errors}`);
        toast("Import processed", "good"); router.refresh();
      } catch (err) { toast((err as Error).message, "bad"); } finally { setPending(false); }
    }}>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-1"><label className="label" htmlFor="imp-file">CSV or JSON file</label><input id="imp-file" name="file" type="file" accept=".csv,.json,text/csv,application/json" required className="input py-1.5" /></div>
        <div><label className="label" htmlFor="imp-ret">Retailer (for listings & prices)</label><select id="imp-ret" name="retailerId" className="input"><option value="">None — catalogue data only</option>{retailers.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        <div><label className="label" htmlFor="imp-kind">Row type</label><select id="imp-kind" name="kind" className="input"><option value="product">Products</option><option value="announcement">Announcements</option></select></div>
      </div>
      <p className="text-xs text-muted">Columns (Google Merchant style): <code>id, title, brand, link, image_link, price, sale_price, currency, availability, size, color, description, release_date, release_status, gender, weight_g, heel_stack_mm, forefoot_stack_mm, drop_mm, midsole, outsole, upper</code>. Only include data from verified sources — rows are validated, de-duplicated and routed through approval rules.</p>
      <button disabled={pending} className="btn-dark btn-sm">{pending ? "Importing…" : "Import & validate"}</button>
      {result && <p className="rounded-xl bg-elevated px-3 py-2 text-xs">{result}</p>}
    </form>
  );
}
