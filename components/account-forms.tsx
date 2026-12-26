"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, useApi } from "./use-api";
import { useToast } from "./toast";

export function ProfileForm({ initial, brands }: { initial: { name: string; displayName: string; bio: string; runningExperience: string; weeklyKm: string; shoeSizeUk: string; favouriteBrandIds: string[] }; brands: { id: string; name: string }[] }) {
  const [f, setF] = useState(initial);
  const { pending, error, run } = useApi();
  const toast = useToast();
  const router = useRouter();
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await run(() => api("/api/me", { method: "PATCH", body: { name: f.name, displayName: f.displayName || null, bio: f.bio || null, runningExperience: f.runningExperience || null, weeklyKm: f.weeklyKm ? Number(f.weeklyKm) : null, shoeSizeUk: f.shoeSizeUk ? Number(f.shoeSizeUk) : null, favouriteBrandIds: f.favouriteBrandIds } }));
    if (r !== undefined) { toast("Profile saved", "good"); router.refresh(); }
  };
  return (
    <form onSubmit={save} className="card space-y-5 p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="p-name">Name</label><input id="p-name" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="label" htmlFor="p-dn">Public display name</label><input id="p-dn" className="input" value={f.displayName} onChange={(e) => setF({ ...f, displayName: e.target.value })} placeholder="Shown on your reviews" /></div>
        <div><label className="label" htmlFor="p-exp">Running experience</label><select id="p-exp" className="input" value={f.runningExperience} onChange={(e) => setF({ ...f, runningExperience: e.target.value })}><option value="">—</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option><option>Competitive</option></select></div>
        <div className="grid grid-cols-2 gap-3"><div><label className="label" htmlFor="p-km">Weekly km</label><input id="p-km" inputMode="numeric" className="input" value={f.weeklyKm} onChange={(e) => setF({ ...f, weeklyKm: e.target.value.replace(/\D/g, "") })} /></div><div><label className="label" htmlFor="p-size">Shoe size (UK)</label><input id="p-size" inputMode="decimal" className="input" value={f.shoeSizeUk} onChange={(e) => setF({ ...f, shoeSizeUk: e.target.value.replace(/[^\d.]/g, "") })} /></div></div>
      </div>
      <div><label className="label" htmlFor="p-bio">Bio</label><textarea id="p-bio" className="input" maxLength={500} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></div>
      <div><p className="label">Favourite brands (we'll alert you about new releases)</p><div className="flex flex-wrap gap-1.5">{brands.map((b) => { const on = f.favouriteBrandIds.includes(b.id); return <button type="button" key={b.id} aria-pressed={on} onClick={() => setF({ ...f, favouriteBrandIds: on ? f.favouriteBrandIds.filter((x) => x !== b.id) : [...f.favouriteBrandIds, b.id] })} className={`chip ${on ? "chip-on" : ""}`}>{b.name}</button>; })}</div></div>
      {error && <p className="text-sm text-bad" role="alert">{error}</p>}
      <button disabled={pending} className="btn-dark">{pending ? "Saving…" : "Save profile"}</button>
    </form>
  );
}

export function ResendVerification() {
  const [sent, setSent] = useState(false);
  return <button onClick={async () => { await api("/api/auth/resend", { method: "POST", body: {} }); setSent(true); }} disabled={sent} className="btn-primary btn-sm">{sent ? "Sent — check your inbox" : "Resend verification email"}</button>;
}

export function CancelAlert({ id }: { id: string }) {
  const router = useRouter();
  return <button onClick={async () => { await api(`/api/price-alerts/${id}`, { method: "DELETE" }); router.refresh(); }} className="text-xs text-muted hover:text-bad">Cancel</button>;
}

export function RemoveWishlist({ id }: { id: string }) {
  const router = useRouter();
  return <button onClick={async () => { await api(`/api/wishlist/${id}`, { method: "DELETE" }); router.refresh(); }} className="text-xs text-muted hover:text-bad">Remove</button>;
}

export function MarkAllRead() {
  const router = useRouter();
  return <button onClick={async () => { await api("/api/notifications", { body: {} }); router.refresh(); }} className="btn-ghost btn-sm">Mark all as read</button>;
}

export function NotificationPrefs({ initial }: { initial: Record<"notifyPriceDrops" | "notifyNewReleases" | "notifyWishlist" | "notifyEmail" | "marketing", boolean> }) {
  const [p, setP] = useState(initial);
  const toast = useToast();
  const toggle = async (k: keyof typeof p) => {
    const next = { ...p, [k]: !p[k] };
    setP(next);
    try { await api("/api/me", { method: "PATCH", body: { [k]: next[k] } }); toast("Preference saved", "good"); } catch (e) { toast((e as Error).message, "bad"); setP(p); }
  };
  const rows: [keyof typeof p, string, string][] = [
    ["notifyEmail", "Email notifications", "Master switch for all non-essential emails"],
    ["notifyPriceDrops", "Price alerts", "When a shoe reaches your target price"],
    ["notifyNewReleases", "New releases", "New shoes from your favourite brands"],
    ["notifyWishlist", "Wishlist updates", "Changes to shoes you've saved"],
    ["marketing", "Newsletter & offers", "Optional marketing emails (separate consent)"],
  ];
  return <ul className="card divide-y divide-line">{rows.map(([k, l, d]) => <li key={k} className="flex items-center justify-between gap-4 px-5 py-4"><div><p className="font-medium">{l}</p><p className="text-xs text-muted">{d}</p></div><button role="switch" aria-checked={p[k]} aria-label={l} onClick={() => toggle(k)} className={`relative h-6 w-11 shrink-0 rounded-full transition ${p[k] ? "bg-accent" : "bg-line"}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${p[k] ? "left-[22px]" : "left-0.5"}`} /></button></li>)}</ul>;
}

export function DeleteAccount({ hasPassword }: { hasPassword: boolean }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const { pending, error, run } = useApi();
  const router = useRouter();
  if (!open) return <button onClick={() => setOpen(true)} className="btn border border-bad/40 text-bad hover:bg-bad/5">Delete my account</button>;
  return (
    <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if ((await run(() => api("/api/me", { method: "DELETE", body: { password, confirm } }))) !== undefined) { router.push("/"); router.refresh(); } }}>
      <p className="text-sm">This permanently deletes your profile, wishlist, alerts and notifications. Published reviews are anonymised. This cannot be undone.</p>
      {hasPassword && <input type="password" className="input" placeholder="Current password" value={password} onChange={(e) => setPassword(e.target.value)} required aria-label="Current password" />}
      <input className="input" placeholder='Type "DELETE" to confirm' value={confirm} onChange={(e) => setConfirm(e.target.value)} required aria-label="Type DELETE to confirm" />
      {error && <p className="text-sm text-bad" role="alert">{error}</p>}
      <div className="flex gap-2"><button type="button" onClick={() => setOpen(false)} className="btn-ghost">Cancel</button><button disabled={pending || confirm !== "DELETE"} className="btn bg-bad text-white">Permanently delete</button></div>
    </form>
  );
}

/** Change password (or set one for accounts created with Google sign-in). Signs out other devices. */
export function ChangePassword({ hasPassword }: { hasPassword: boolean }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const { pending, error, run } = useApi();
  const toast = useToast();
  const mismatch = again.length > 0 && next !== again;
  const strong = next.length >= 10 && /[a-zA-Z]/.test(next) && /\d/.test(next);
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); if (mismatch || !strong) return;
      if ((await run(() => api("/api/me/password", { method: "POST", body: { currentPassword: hasPassword ? current : undefined, newPassword: next } }))) !== undefined) {
        setCurrent(""); setNext(""); setAgain(""); toast(hasPassword ? "Password changed. Other devices were signed out." : "Password set. You can now sign in with your email too.", "good");
      }
    }}>
      {!hasPassword && <p className="text-sm text-muted">You signed up with Google. Set a password if you also want to sign in with your email.</p>}
      {hasPassword && <div><label className="label" htmlFor="pw-current">Current password</label><input id="pw-current" type={show ? "text" : "password"} autoComplete="current-password" className="input" value={current} onChange={(e) => setCurrent(e.target.value)} required /></div>}
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="pw-new">New password</label><input id="pw-new" type={show ? "text" : "password"} autoComplete="new-password" className="input" value={next} onChange={(e) => setNext(e.target.value)} required minLength={10} maxLength={128} aria-describedby="pw-hint" /></div>
        <div><label className="label" htmlFor="pw-again">Repeat new password</label><input id="pw-again" type={show ? "text" : "password"} autoComplete="new-password" className="input" value={again} onChange={(e) => setAgain(e.target.value)} required aria-invalid={mismatch || undefined} /></div>
      </div>
      <p id="pw-hint" className={`text-xs ${next && !strong ? "text-warn" : "text-muted"}`}>{mismatch ? <span className="text-bad">The two new passwords don't match.</span> : "At least 10 characters, with letters and numbers."}</p>
      <label className="flex items-center gap-2 text-xs text-muted"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords</label>
      {error && <p className="text-sm text-bad" role="alert">{error}</p>}
      <button className="btn-primary" disabled={pending || mismatch || !strong || !again || (hasPassword && !current)}>{pending ? "Saving…" : hasPassword ? "Change password" : "Set password"}</button>
    </form>
  );
}
