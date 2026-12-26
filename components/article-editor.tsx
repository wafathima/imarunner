"use client";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { marked } from "marked";
import DOMPurify from "isomorphic-dompurify";
import { api, useApi } from "./use-api";
import { useToast } from "./toast";

type A = { id?: string; title: string; slug: string; type: string; excerpt: string; bodyMd: string; coverImageUrl: string; seoTitle: string; seoDescription: string; status: string; publishAt: string; isSponsored: boolean; categoryId: string };

/** Rich markdown editor: formatting toolbar, image upload, live sanitized preview, SEO fields, scheduling. */
export function ArticleEditor({ initial, categories, canPublish }: { initial: A; categories: [string, string][]; canPublish: boolean }) {
  const [a, setA] = useState<A>(initial);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const ta = useRef<HTMLTextAreaElement>(null);
  const { pending, error, run } = useApi();
  const toast = useToast();
  const router = useRouter();
  const set = <K extends keyof A>(k: K, v: A[K]) => setA((s) => ({ ...s, [k]: v }));
  const html = useMemo(() => DOMPurify.sanitize(marked.parse(a.bodyMd || "", { async: false }) as string), [a.bodyMd]);

  const wrap = (before: string, after = before, placeholder = "text") => {
    const el = ta.current!; const { selectionStart: s, selectionEnd: e, value } = el;
    const sel = value.slice(s, e) || placeholder;
    set("bodyMd", value.slice(0, s) + before + sel + after + value.slice(e));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + before.length, s + before.length + sel.length); });
  };
  const line = (prefix: string) => {
    const el = ta.current!; const { selectionStart: s, value } = el;
    const start = value.lastIndexOf("\n", s - 1) + 1;
    set("bodyMd", value.slice(0, start) + prefix + value.slice(start));
  };
  const upload = async (file: File) => {
    const fd = new FormData(); fd.append("file", file);
    const res = await fetch("/api/admin/uploads", { method: "POST", body: fd });
    const j = await res.json();
    if (!j.ok) return toast(j.error?.message ?? "Upload failed", "bad");
    wrap(`![`, `](${j.data.url})`, "image description");
    toast("Image uploaded", "good");
  };
  const save = async (status?: string) => {
    const body = { ...a, status: status ?? a.status, slug: a.slug || null, excerpt: a.excerpt || null, coverImageUrl: a.coverImageUrl || null, seoTitle: a.seoTitle || null, seoDescription: a.seoDescription || null, publishAt: a.publishAt ? new Date(a.publishAt).toISOString() : null, categoryId: a.categoryId || null };
    const r = await run(() => (a.id ? api<{ id: string }>(`/api/admin/articles/${a.id}`, { method: "PUT", body }) : api<{ id: string; sentForEditorialReview?: boolean }>("/api/admin/articles", { body })));
    if (r) {
      toast((r as { sentForEditorialReview?: boolean }).sentForEditorialReview ? "Saved and sent for editorial review" : "Saved", "good");
      if (status) set("status", status);
      if (!a.id) router.push(`/admin/content/${r.id}`); else router.refresh();
    }
  };
  const btn = "rounded-lg px-2 py-1 text-xs font-semibold hover:bg-elevated";
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <input aria-label="Title" className="w-full bg-transparent font-display text-3xl font-bold outline-none placeholder:text-muted" placeholder="Article title" value={a.title} onChange={(e) => set("title", e.target.value)} />
        <textarea aria-label="Excerpt" className="input" rows={2} placeholder="Short excerpt / standfirst" value={a.excerpt} onChange={(e) => set("excerpt", e.target.value)} />
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-1 border-b border-line px-2 py-1.5">
            <button type="button" className={btn} onClick={() => wrap("**")}>B</button><button type="button" className={`${btn} italic`} onClick={() => wrap("_")}>I</button>
            <button type="button" className={btn} onClick={() => line("## ")}>H2</button><button type="button" className={btn} onClick={() => line("### ")}>H3</button>
            <button type="button" className={btn} onClick={() => line("- ")}>• List</button><button type="button" className={btn} onClick={() => line("1. ")}>1. List</button>
            <button type="button" className={btn} onClick={() => line("> ")}>❝ Quote</button><button type="button" className={btn} onClick={() => wrap("[", "](https://)", "link text")}>Link</button>
            <label className={`${btn} cursor-pointer`}>🖼 Image<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /></label>
            <span className="ml-auto flex rounded-lg bg-elevated p-0.5 text-xs">{(["write", "preview"] as const).map((t) => <button key={t} type="button" onClick={() => setTab(t)} className={`rounded-md px-2 py-0.5 ${tab === t ? "bg-surface font-semibold shadow-sm" : ""}`}>{t}</button>)}</span>
          </div>
          {tab === "write" ? <textarea ref={ta} aria-label="Body (Markdown)" className="min-h-[520px] w-full resize-y bg-surface p-4 font-mono text-sm outline-none" value={a.bodyMd} onChange={(e) => set("bodyMd", e.target.value)} /> : <div className="prose-rs min-h-[520px] p-6" dangerouslySetInnerHTML={{ __html: html }} />}
        </div>
        {error && <p className="text-sm text-bad" role="alert">{error}</p>}
      </div>
      <aside className="space-y-4">
        <div className="card space-y-3 p-4">
          <p className="label">Publishing</p>
          <p className="text-sm">Status: <b>{a.status.toLowerCase()}</b></p>
          <div><label className="label" htmlFor="ae-sched">Schedule publish</label><input id="ae-sched" type="datetime-local" className="input" value={a.publishAt} onChange={(e) => set("publishAt", e.target.value)} /></div>
          <div className="flex flex-wrap gap-2">
            <button disabled={pending} onClick={() => save()} className="btn-ghost btn-sm">Save draft</button>
            {canPublish ? (<>
              {a.publishAt && <button disabled={pending} onClick={() => save("SCHEDULED")} className="btn-ghost btn-sm">Schedule</button>}
              <button disabled={pending} onClick={() => save("PUBLISHED")} className="btn-primary btn-sm">Publish</button>
            </>) : <button disabled={pending} onClick={() => save("PUBLISHED")} className="btn-primary btn-sm">Submit for review</button>}
          </div>
          {a.status === "PUBLISHED" && canPublish && <button onClick={() => save("DRAFT")} className="text-xs text-muted hover:text-bad">Unpublish</button>}
        </div>
        <div className="card space-y-3 p-4">
          <div><label className="label" htmlFor="ae-type">Type</label><select id="ae-type" className="input" value={a.type} onChange={(e) => set("type", e.target.value)}>{[["BUYING_GUIDE", "Buying guide"], ["REVIEW", "Expert review"], ["COMPARISON", "Comparison"], ["BRAND", "Brand article"], ["TECHNOLOGY", "Technology explainer"], ["RELEASE", "Release announcement"], ["RANKING", "Best-shoe ranking"], ["PRICE_GUIDE", "Price guide"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          {a.type === "BUYING_GUIDE" && <div><label className="label" htmlFor="ae-cat">Guide category</label><select id="ae-cat" className="input" value={a.categoryId} onChange={(e) => set("categoryId", e.target.value)}><option value="">—</option>{categories.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>}
          <div><label className="label" htmlFor="ae-slug">Slug</label><input id="ae-slug" className="input font-mono text-xs" placeholder="auto from title" value={a.slug} onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} /></div>
          <div><label className="label" htmlFor="ae-cover">Cover image URL</label><input id="ae-cover" className="input" value={a.coverImageUrl} onChange={(e) => set("coverImageUrl", e.target.value)} /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={a.isSponsored} onChange={(e) => set("isSponsored", e.target.checked)} />Sponsored (labelled publicly)</label>
        </div>
        <div className="card space-y-3 p-4">
          <p className="label">SEO</p>
          <div><label className="label" htmlFor="ae-st">SEO title ({a.seoTitle.length}/70)</label><input id="ae-st" maxLength={70} className="input" value={a.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} /></div>
          <div><label className="label" htmlFor="ae-sd">Meta description ({a.seoDescription.length}/170)</label><textarea id="ae-sd" maxLength={170} rows={3} className="input" value={a.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} /></div>
          <div className="rounded-xl bg-elevated p-3 text-xs"><p className="truncate text-[#1a0dab] dark:text-accent">{a.seoTitle || a.title || "Title"}</p><p className="truncate text-good">imarunner.in/guides/{a.slug || "slug"}</p><p className="line-clamp-2 text-muted">{a.seoDescription || a.excerpt || "Description"}</p></div>
        </div>
      </aside>
    </div>
  );
}
