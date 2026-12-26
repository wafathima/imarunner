"use client";
import { useSession } from "./session";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api, useApi } from "./use-api";

function GoogleButton({ enabled, next }: { enabled: boolean; next: string }) {
  if (!enabled) return <p className="rounded-xl bg-elevated px-3 py-2 text-center text-xs text-muted">Google sign-in: Not Connected (set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET)</p>;
  return <a href={`/api/auth/google?next=${encodeURIComponent(next)}`} className="btn-ghost w-full"><svg viewBox="0 0 48 48" className="h-4 w-4" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>Continue with Google</a>;
}

export function LoginForm({ google }: { google: boolean }) {
  const sp = useSearchParams();
  const next = sp.get("next") && sp.get("next")!.startsWith("/") ? sp.get("next")! : "/profile";
  const [f, setF] = useState({ email: "", password: "" });
  const { pending, error, run } = useApi();
  const router = useRouter();
  const session = useSession();
  return (
    <div className="space-y-4">
      <GoogleButton enabled={google} next={next} />
      <div className="flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
      <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if ((await run(() => api("/api/auth/login", { body: f }))) !== undefined) { session.refresh(); router.push(next); router.refresh(); } }}>
        <div><label className="label" htmlFor="l-email">Email</label><input id="l-email" type="email" autoComplete="email" required className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div><div className="flex justify-between"><label className="label" htmlFor="l-pass">Password</label><Link href="/forgot-password" className="-my-2 inline-flex items-center px-1 py-2 text-xs text-accent">Forgot?</Link></div><input id="l-pass" type="password" autoComplete="current-password" required className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
        {(error || sp.get("error")) && <p className="text-sm text-bad" role="alert">{error ?? "Sign-in with Google failed. Please try again."}</p>}
        <button disabled={pending} className="btn-dark w-full">{pending ? "Signing in…" : "Sign in"}</button>
      </form>
      <p className="text-center text-sm text-muted">New to I’m a Runner? <Link href={`/register?next=${encodeURIComponent(next)}`} className="link">Create an account</Link></p>
    </div>
  );
}

export function RegisterForm({ google }: { google: boolean }) {
  const sp = useSearchParams();
  const next = sp.get("next")?.startsWith("/") ? sp.get("next")! : "/profile";
  const [f, setF] = useState({ name: "", email: "", password: "", acceptTerms: false, marketing: false });
  const { pending, error, run } = useApi();
  const router = useRouter();
  const session = useSession();
  return (
    <div className="space-y-4">
      <GoogleButton enabled={google} next={next} />
      <div className="flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
      <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if ((await run(() => api("/api/auth/register", { body: f }))) !== undefined) { session.refresh(); router.push(`${next}${next.includes("?") ? "&" : "?"}welcome=1`); router.refresh(); } }}>
        <div><label className="label" htmlFor="r-name">Name</label><input id="r-name" autoComplete="name" required className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="label" htmlFor="r-email">Email</label><input id="r-email" type="email" autoComplete="email" required className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div><label className="label" htmlFor="r-pass">Password</label><input id="r-pass" type="password" autoComplete="new-password" required minLength={10} className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /><p className="mt-1 text-xs text-muted">At least 10 characters with letters and numbers.</p></div>
        <label className="flex gap-2 text-sm"><input type="checkbox" required checked={f.acceptTerms} onChange={(e) => setF({ ...f, acceptTerms: e.target.checked })} /><span>I agree to the <Link href="/terms" className="link">terms</Link> and <Link href="/privacy" className="link">privacy policy</Link>.</span></label>
        <label className="flex gap-2 text-sm text-muted"><input type="checkbox" checked={f.marketing} onChange={(e) => setF({ ...f, marketing: e.target.checked })} /><span>Email me release and deal updates (optional, withdraw any time).</span></label>
        {error && <p className="text-sm text-bad" role="alert">{error}</p>}
        <button disabled={pending} className="btn-dark w-full">{pending ? "Creating account…" : "Create account"}</button>
      </form>
      <p className="text-center text-sm text-muted">Already have an account? <Link href="/login" className="link">Sign in</Link></p>
    </div>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const { pending, error, run } = useApi();
  if (sent) return <p className="text-sm">If an account exists for <b>{email}</b>, we've emailed a reset link. It expires in 1 hour.</p>;
  return (
    <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if ((await run(() => api("/api/auth/forgot", { body: { email } }))) !== undefined) setSent(true); }}>
      <div><label className="label" htmlFor="f-email">Email</label><input id="f-email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      {error && <p className="text-sm text-bad" role="alert">{error}</p>}
      <button disabled={pending} className="btn-dark w-full">Send reset link</button>
    </form>
  );
}

export function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const { pending, error, run } = useApi();
  const router = useRouter();
  const session = useSession();
  if (!token) return <p className="text-sm text-bad">This reset link is missing its token. <Link href="/forgot-password" className="link">Request a new one</Link>.</p>;
  return (
    <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if ((await run(() => api("/api/auth/reset", { body: { token, password } }))) !== undefined) { session.refresh(); router.push("/profile"); router.refresh(); } }}>
      <div><label className="label" htmlFor="rp">New password</label><input id="rp" type="password" autoComplete="new-password" minLength={10} required className="input" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
      {error && <p className="text-sm text-bad" role="alert">{error}</p>}
      <button disabled={pending} className="btn-dark w-full">Set new password</button>
    </form>
  );
}
