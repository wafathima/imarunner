"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useToast } from "./toast";
import { useConfirm } from "./confirm-dialog";
import { Icon } from "./icons";
import { MAX_SHOE_PHOTOS, PHOTO_ANGLES, PHOTO_SLOTS, PHOTO_SOURCES, angleOf, moveTo, photoAlt, type PhotoSource } from "@/lib/shoe-photo-slots";

export type ManagedPhoto = { id: string; url: string; alt: string; credit: string | null; licence: string | null };

const MAX_EDGE = 2000;
const MAX_UPLOAD = 5 * 1024 * 1024;

/** Phone photos are often 8–15 MB. Shrink anything over 2000px (or over 5 MB) to WebP in the browser before it is sent. */
export async function prepare(file: File): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) throw new Error(`${file.name}: use JPG, PNG, WebP or AVIF`);
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file); } catch { if (file.size > MAX_UPLOAD) throw new Error(`${file.name} is over 5 MB`); return file; }
  const scale = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height));
  if (scale === 1 && file.size <= MAX_UPLOAD) { bmp.close(); return file; }
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  const out = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.88));
  if (!out || out.size > MAX_UPLOAD) throw new Error(`${file.name} is too large even after resizing`);
  return out;
}

/** Four photo slots for one shoe: upload several at once, drag or use arrows to reorder, pick the main photo, remove with confirmation. */
export function ShoePhotoManager({ generationId, name, photos }: { generationId: string; name: string; photos: ManagedPhoto[] }) {
  const router = useRouter(); const toast = useToast();
  const [dialog, confirm] = useConfirm();
  const [items, setItems] = useState(photos);
  useEffect(() => setItems(photos), [photos]);
  const [source, setSource] = useState<PhotoSource>("own");
  const [credit, setCredit] = useState<string>(PHOTO_SOURCES.own.credit);
  const [licence, setLicence] = useState<string>(PHOTO_SOURCES.own.licence);
  const [rights, setRights] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overSlot, setOverSlot] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const free = MAX_SHOE_PHOTOS - items.length;

  const pickSource = (s: PhotoSource) => { setSource(s); setCredit(PHOTO_SOURCES[s].credit ?? ""); setLicence(PHOTO_SOURCES[s].licence ?? ""); };

  async function upload(files: File[]) {
    if (!files.length) return;
    if (!rights) { toast("Tick the box to confirm you have the right to use these photos", "bad"); return; }
    if (licence.trim().length < 2) { toast("Say where the photos come from (licence or permission)", "bad"); return; }
    if (free <= 0) { toast(`This shoe already has ${MAX_SHOE_PHOTOS} photos. Remove one first.`, "bad"); return; }
    const batch = files.slice(0, free);
    if (files.length > free) toast(`Only ${free} more photo${free === 1 ? "" : "s"} fit, so the first ${free} will be added`);
    let added = 0;
    try {
      for (let i = 0; i < batch.length; i++) {
        setBusy(`Uploading ${i + 1} of ${batch.length}…`);
        const blob = await prepare(batch[i]);
        const fd = new FormData(); fd.append("file", blob, batch[i].name);
        const up = await (await fetch("/api/admin/uploads", { method: "POST", body: fd })).json();
        if (!up.ok) throw new Error(up.error?.message ?? "Upload failed");
        const at = await (await fetch(`/api/admin/products/${generationId}/images`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: up.data.url, alt: photoAlt(name, items.length + i), credit: credit.trim() || null, licence: licence.trim() }) })).json();
        if (!at.ok) throw new Error(at.error?.message ?? "Could not attach the photo");
        setItems((x) => [...x, at.data]); added++;
      }
      toast(added === 1 ? "Photo added" : `${added} photos added`, "good");
    } catch (e) { toast((e as Error).message, "bad"); }
    finally { setBusy(null); if (input.current) input.current.value = ""; router.refresh(); }
  }

  async function reorder(next: ManagedPhoto[]) {
    const prev = items; setItems(next);
    const r = await (await fetch(`/api/admin/products/${generationId}/images`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order: next.map((p) => p.id) }) })).json().catch(() => ({ ok: false }));
    if (!r.ok) { setItems(prev); toast(r.error?.message ?? "Could not save the new order", "bad"); return; }
    router.refresh();
  }
  async function setAngle(p: ManagedPhoto, angle: string) {
    const r = await (await fetch(`/api/admin/products/${generationId}/images`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ imageId: p.id, angle }) })).json().catch(() => ({ ok: false }));
    if (!r.ok) { toast(r.error?.message ?? "Could not save the angle", "bad"); return; }
    setItems((x) => x.map((y) => (y.id === p.id ? { ...y, alt: r.data.alt } : y))); router.refresh();
  }
  const move = (id: string, to: number) => { const ids = moveTo(items.map((p) => p.id), id, to); reorder(ids.map((x) => items.find((p) => p.id === x)!)); };

  async function remove(p: ManagedPhoto, i: number) {
    const ok = await confirm({ title: "Remove this photo?", body: i === 0 && items.length > 1 ? "It is the main photo. The next one will become the main photo on cards and search results." : "It will disappear from the shoe page straight away.", confirmLabel: "Remove photo", destructive: true });
    if (!ok) return;
    const r = await (await fetch(`/api/admin/products/${generationId}/images?imageId=${p.id}`, { method: "DELETE" })).json().catch(() => ({ ok: false }));
    if (!r.ok) { toast(r.error?.message ?? "Could not remove the photo", "bad"); return; }
    setItems((x) => x.filter((y) => y.id !== p.id)); toast("Photo removed", "good"); router.refresh();
  }

  const onDropFiles = (e: React.DragEvent) => { e.preventDefault(); setOverSlot(null); if (dragId) return; upload(Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"))); };

  return (
    <div className="space-y-4 p-5" onDragOver={(e) => e.preventDefault()} onDrop={onDropFiles}>
      {dialog}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm"><b>{items.length} / {MAX_SHOE_PHOTOS}</b> photos <span className="text-muted">· the first one is the main photo on cards, search and social shares</span></p>
        <div className="h-1.5 w-40 overflow-hidden rounded-full bg-elevated" aria-hidden><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(items.length / MAX_SHOE_PHOTOS) * 100}%` }} /></div>
      </div>

      <ol className="grid grid-cols-2 gap-3" aria-label={`Photos of ${name}`}>
        {Array.from({ length: MAX_SHOE_PHOTOS }, (_, i) => {
          const p = items[i];
          if (!p) return (
            <li key={`empty-${i}`}>
              <button type="button" disabled={!!busy} onClick={() => input.current?.click()} onDragOver={(e) => { e.preventDefault(); setOverSlot(i); }} onDragLeave={() => setOverSlot(null)}
                className={`flex aspect-square w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed text-xs transition ${overSlot === i ? "border-accent bg-accent-soft/60 text-accent" : "border-line text-muted hover:border-accent/60 hover:text-accent"} disabled:opacity-50`}>
                <Icon.Plus size={20} />
                <span className="font-semibold">{PHOTO_SLOTS[i]}</span>
                <span>{i === 0 ? "Main photo" : "Click or drop"}</span>
              </button>
            </li>
          );
          return (
            <li key={p.id}
              onDragOver={(e) => { e.preventDefault(); setOverSlot(i); }} onDragLeave={() => setOverSlot(null)}
              onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setOverSlot(null); if (dragId && dragId !== p.id) move(dragId, i); setDragId(null); }}
              className={`group relative overflow-hidden rounded-2xl border bg-surface transition ${overSlot === i && dragId ? "border-accent ring-2 ring-accent/30" : "border-line"} ${dragId === p.id ? "opacity-40" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={p.alt} title="Drag to reorder" className="aspect-square w-full cursor-grab bg-elevated object-contain active:cursor-grabbing" draggable
                onDragStart={(e) => { setDragId(p.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", p.id); }} onDragEnd={() => { setDragId(null); setOverSlot(null); }} />
              {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-white">Main</span>}
              <div className="space-y-1.5 border-t border-line p-2">
                <select aria-label={`Angle of photo ${i + 1}`} value={angleOf(p.alt) ?? ""} onChange={(e) => setAngle(p, e.target.value)} className="w-full rounded-lg border border-line bg-surface px-2 py-1 text-xs">
                  {!angleOf(p.alt) && <option value="">Choose angle…</option>}
                  {PHOTO_ANGLES.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
                <p className="truncate text-[11px] text-muted" title={p.licence ?? ""}>{p.credit ?? p.licence ?? "No credit"}</p>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => move(p.id, i - 1)} disabled={i === 0} className="grid h-7 w-7 place-items-center rounded-lg border border-line hover:border-accent disabled:opacity-30" aria-label={`Move photo ${i + 1} earlier`}><Icon.Arrow size={13} className="rotate-180" /></button>
                  <button type="button" onClick={() => move(p.id, i + 1)} disabled={i === items.length - 1} className="grid h-7 w-7 place-items-center rounded-lg border border-line hover:border-accent disabled:opacity-30" aria-label={`Move photo ${i + 1} later`}><Icon.Arrow size={13} /></button>
                  {i > 0 && <button type="button" onClick={() => move(p.id, 0)} className="whitespace-nowrap rounded-lg border border-line px-2 py-1 text-[11px] font-medium hover:border-accent hover:text-accent">Make main</button>}
                  <button type="button" onClick={() => remove(p, i)} className="ml-auto rounded-lg px-2 py-1 text-[11px] font-medium text-bad hover:bg-bad/10">Remove</button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {free > 0 && (
        <div className="grid gap-3 rounded-2xl border border-line bg-elevated/50 p-4 sm:grid-cols-2">
          <label className="text-xs sm:col-span-2"><span className="label">Photo source</span>
            <select className="input" value={source} onChange={(e) => pickSource(e.target.value as PhotoSource)}>{Object.entries(PHOTO_SOURCES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
          </label>
          <label className="text-xs"><span className="label">Credit shown on the photo</span><input className="input" value={credit} onChange={(e) => setCredit(e.target.value)} placeholder="e.g. Image: ASICS press kit" maxLength={200} /></label>
          <label className="text-xs"><span className="label">Licence / permission</span><input className="input" value={licence} onChange={(e) => setLicence(e.target.value)} placeholder="e.g. Brand press kit — editorial use permitted" maxLength={200} /></label>
          
          <label className="flex items-start gap-2 text-xs text-muted sm:col-span-2"><input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} className="mt-0.5" /> I took these photos, or I have written permission or a licence to use them. No images copied from brand or shop websites.</label>
          <button type="button" className="btn-primary h-11 w-full sm:col-span-2" disabled={!!busy || !rights} onClick={() => input.current?.click()}>{busy ?? `Add photos (${free} left)`}</button>
          <p className="text-[11px] text-muted sm:col-span-2">Tip: shoot the four angles in order (side, other side, top, outsole) on a plain light background. JPG, PNG, WebP or AVIF; large phone photos are resized automatically. You can select up to {free} files at once or drop them anywhere here.</p>
        </div>
      )}
      <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => upload(Array.from(e.target.files ?? []))} />
    </div>
  );
}
