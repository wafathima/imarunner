"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, useApi } from "./use-api";
import { useToast } from "./toast";

type Initial = { enabled: boolean; handle: string | null; displayName: string; publicBio: string; city: string; approvedReviews: number };

/** Opt-in public runner profile. Off by default; shows exactly what becomes public before the runner turns it on. */
export function PublicProfileForm({ initial }: { initial: Initial }) {
  const [f, setF] = useState(initial);
  const { pending, error, run } = useApi();
  const toast = useToast();
  const router = useRouter();
  const save = async (enabled: boolean) => {
    const r = await run(() => api<{ enabled: boolean; handle: string | null }>("/api/me/public-profile", { method: "PATCH", body: { enabled, displayName: f.displayName.trim() || null, publicBio: f.publicBio.trim() || null, city: f.city.trim() || null } }));
    if (r === undefined) return;
    setF((x) => ({ ...x, enabled: r.enabled, handle: r.handle }));
    toast(r.enabled ? "Your runner profile is public" : enabled === f.enabled ? "Saved" : "Your runner profile is now private", "good");
    router.refresh();
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(f.enabled); }} className="card space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-md">
          <p className="font-semibold">Public runner profile</p>
          <p className="mt-1 text-sm text-muted">Off by default. When on, your display name, city, bio, month you joined and your <em>approved</em> reviews and their photos appear on a public page, and your name on reviews links to it. Your email and real name are never shown.</p>
        </div>
        <button type="button" role="switch" aria-checked={f.enabled} aria-label="Public runner profile" disabled={pending} onClick={() => save(!f.enabled)}
          className={`relative h-7 w-12 shrink-0 rounded-full transition ${f.enabled ? "bg-accent" : "bg-line"} disabled:opacity-60`}>
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${f.enabled ? "left-6" : "left-1"}`} />
        </button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="pp-name">Public display name <span className="font-normal text-muted">(required to go public)</span></label><input id="pp-name" className="input" maxLength={40} value={f.displayName} onChange={(e) => setF({ ...f, displayName: e.target.value })} placeholder="e.g. Asha R." /></div>
        <div><label className="label" htmlFor="pp-city">City <span className="font-normal text-muted">(optional)</span></label><input id="pp-city" className="input" maxLength={40} value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} placeholder="e.g. Pune" /></div>
      </div>
      <div>
        <label className="label" htmlFor="pp-bio">Short bio <span className="font-normal text-muted">(optional, no links)</span></label>
        <textarea id="pp-bio" className="input resize-y" rows={2} maxLength={160} value={f.publicBio} onChange={(e) => setF({ ...f, publicBio: e.target.value })} placeholder="e.g. Weekend half-marathoner, training for my first full." />
        <p className="mt-1 text-right text-[11px] text-muted">{f.publicBio.length}/160</p>
      </div>
      {error && <p className="text-sm text-bad" role="alert">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          {f.enabled && f.handle
            ? <>Live at <Link href={`/runners/${f.handle}`} className="link">/runners/{f.handle}</Link>{initial.approvedReviews === 0 ? " — it will list reviews once one is approved." : "."}</>
            : "Your profile is private."}
        </p>
        <button disabled={pending} className="btn-dark btn-sm">{pending ? "Saving…" : "Save profile details"}</button>
      </div>
    </form>
  );
}
