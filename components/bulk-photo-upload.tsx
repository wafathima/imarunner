"use client";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { useToast } from "./toast";
import { prepare } from "./shoe-photo-manager";
import { matchPhotoFile } from "@/lib/photo-filenames";
import { MAX_SHOE_PHOTOS, PHOTO_SOURCES, photoAlt, type PhotoSource } from "@/lib/shoe-photo-slots";

type Shoe = { id: string; slug: string; name: string; count: number };
type Row = { file: File; slug: string | null; order: number; status: "ready" | "unmatched" | "full" | "uploading" | "done" | "error"; note?: string };

/** Upload a folder of photos named after the shoe slug, e.g. nike-pegasus-41-1.jpg … nike-pegasus-41-4.jpg. */
export function BulkPhotoUpload({ shoes }: { shoes: Shoe[] }) {
  const router = useRouter(); const toast = useToast();
  const bySlug = useMemo(() => new Map(shoes.map((s) => [s.slug, s])), [shoes]);
  const slugs = useMemo(() => new Set(shoes.map((s) => s.slug)), [shoes]);
  const [rows, setRows] = useState<Row[]>([]);
  const [source, setSource] = useState<PhotoSource>("own");
  const [rights, setRights] = useState(false);
  const [running, setRunning] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function pick(files: File[]) {
    const imgs = files.filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f.name));
    const matched = imgs.map((file) => ({ file, m: matchPhotoFile(file.name, slugs) }));
    matched.sort((a, b) => (a.m?.slug ?? "~").localeCompare(b.m?.slug ?? "~") || (a.m?.order ?? 0) - (b.m?.order ?? 0) || a.file.name.localeCompare(b.file.name));
    const room = new Map(shoes.map((s) => [s.slug, MAX_SHOE_PHOTOS - s.count]));
    setRows(matched.map(({ file, m }) => {
      if (!m) return { file, slug: null, order: 0, status: "unmatched", note: "No shoe with this name" };
      const left = room.get(m.slug) ?? 0;
      if (left <= 0) return { file, slug: m.slug, order: m.order, status: "full", note: `Already has ${MAX_SHOE_PHOTOS} photos` };
      room.set(m.slug, left - 1);
      return { file, slug: m.slug, order: m.order, status: "ready" };
    }));
  }

  async function run() {
    if (!rights) { toast("Tick the box to confirm you have the right to use these photos", "bad"); return; }
    setRunning(true);
    const src = PHOTO_SOURCES[source];
    const added = new Map<string, number>();
    let ok = 0, failed = 0;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]; if (r.status !== "ready" || !r.slug) continue;
      const shoe = bySlug.get(r.slug)!;
      setRows((x) => x.map((y, j) => (j === i ? { ...y, status: "uploading" } : y)));
      try {
        const blob = await prepare(r.file);
        const fd = new FormData(); fd.append("file", blob, r.file.name);
        const up = await (await fetch("/api/admin/uploads", { method: "POST", body: fd })).json();
        if (!up.ok) throw new Error(up.error?.message ?? "Upload failed");
        const pos = shoe.count + (added.get(r.slug) ?? 0);
        const at = await (await fetch(`/api/admin/products/${shoe.id}/images`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: up.data.url, alt: photoAlt(shoe.name, pos), credit: src.credit, licence: src.licence ?? "Licensed" }) })).json();
        if (!at.ok) throw new Error(at.error?.message ?? "Could not attach");
        added.set(r.slug, (added.get(r.slug) ?? 0) + 1); ok++;
        setRows((x) => x.map((y, j) => (j === i ? { ...y, status: "done" } : y)));
      } catch (e) {
        failed++;
        setRows((x) => x.map((y, j) => (j === i ? { ...y, status: "error", note: (e as Error).message } : y)));
      }
    }
    setRunning(false); router.refresh();
    toast(`${ok} photo${ok === 1 ? "" : "s"} added${failed ? `, ${failed} failed` : ""}`, failed ? "bad" : "good");
  }

  const ready = rows.filter((r) => r.status === "ready").length;
  const done = rows.filter((r) => r.status === "done").length;
  const failedN = rows.filter((r) => r.status === "error").length;
  const skipped = rows.filter((r) => r.status === "unmatched" || r.status === "full").length;
  const shoesTouched = new Set(rows.filter((r) => r.status === "ready").map((r) => r.slug)).size;
  const pill: Record<Row["status"], string> = { ready: "bg-accent-soft text-accent", unmatched: "bg-bad/10 text-bad", full: "bg-warn/10 text-warn", uploading: "bg-elevated text-ink", done: "bg-good/10 text-good", error: "bg-bad/10 text-bad" };
  const word: Record<Row["status"], string> = { ready: "Ready", unmatched: "Not matched", full: "Shoe full", uploading: "Uploading…", done: "Added", error: "Failed" };

  return (
    <div className="space-y-4 p-5">
      <p className="text-sm text-muted">Name each file after the shoe&apos;s web address, then a number for the order: <code className="rounded bg-elevated px-1">nike-pegasus-41-1.jpg</code>, <code className="rounded bg-elevated px-1">nike-pegasus-41-2.jpg</code> … up to 4 per shoe. The slug is shown under each shoe name in the list below.</p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs"><span className="label">Photo source</span>
          <select className="input py-2" value={source} onChange={(e) => setSource(e.target.value as PhotoSource)}>{(Object.keys(PHOTO_SOURCES) as PhotoSource[]).filter((k) => k !== "other").map((k) => <option key={k} value={k}>{PHOTO_SOURCES[k].label}</option>)}</select>
        </label>
        <button type="button" className="btn-ghost" disabled={running} onClick={() => input.current?.click()}>Choose photos…</button>
        <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { pick(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      </div>
      {rows.length > 0 && (
        <>
          <p className="text-sm" aria-live="polite">
            {done > 0 && <><b className="text-good">{done} added</b>{ready > 0 || failedN > 0 ? " · " : ""}</>}
            {ready > 0 && <><b>{ready}</b> photo{ready === 1 ? "" : "s"} ready for <b>{shoesTouched}</b> shoe{shoesTouched === 1 ? "" : "s"}</>}
            {failedN > 0 && <b className="text-bad">{failedN} failed</b>}
            {skipped > 0 && <span className="text-muted"> · {skipped} skipped</span>}
          </p>
          <div className="max-h-72 overflow-y-auto rounded-2xl border border-line">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-elevated text-muted"><tr><th className="px-3 py-2 font-medium">File</th><th className="px-3 py-2 font-medium">Shoe</th><th className="px-3 py-2 font-medium">Status</th></tr></thead>
              <tbody>{rows.map((r, i) => (
                <tr key={i} className="border-t border-line">
                  <td className="max-w-[14rem] truncate px-3 py-1.5 font-mono">{r.file.name}</td>
                  <td className="px-3 py-1.5">{r.slug ? bySlug.get(r.slug)?.name : <span className="text-muted">—</span>}</td>
                  <td className="px-3 py-1.5"><span className={`rounded-full px-2 py-0.5 font-semibold ${pill[r.status]}`} title={r.note}>{word[r.status]}</span>{r.note && r.status !== "unmatched" && <span className="ml-2 text-muted">{r.note}</span>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <label className="flex items-start gap-2 text-xs text-muted"><input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} className="mt-0.5" /> I took these photos, or I have written permission or a licence to use them. No images copied from brand or shop websites.</label>
          <div className="flex gap-2">
            {(ready > 0 || running) && <button type="button" className="btn-primary" disabled={running || !rights} onClick={run}>{running ? "Uploading…" : `Upload ${ready} photo${ready === 1 ? "" : "s"}`}</button>}
            <button type="button" className="btn-ghost" disabled={running} onClick={() => setRows([])}>{ready > 0 ? "Clear" : "Done"}</button>
          </div>
        </>
      )}
    </div>
  );
}
