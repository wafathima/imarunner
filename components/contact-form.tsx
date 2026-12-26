"use client";
import { useState } from "react";
import { api, useApi } from "./use-api";
export function ContactForm() {
  const [f, setF] = useState({ name: "", email: "", topic: "general", message: "" });
  const [sent, setSent] = useState(false);
  const { pending, error, run } = useApi();
  if (sent) return <div className="card p-6"><h2 className="font-semibold">Thanks — message received.</h2><p className="mt-1 text-sm text-muted">We usually reply within two working days.</p></div>;
  return (
    <form className="card space-y-4 p-6" onSubmit={async (e) => { e.preventDefault(); if ((await run(() => api("/api/contact", { body: f }))) !== undefined) setSent(true); }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="c-name">Name</label><input id="c-name" className="input" required maxLength={100} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="label" htmlFor="c-email">Email</label><input id="c-email" type="email" className="input" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
      </div>
      <div><label className="label" htmlFor="c-topic">Topic</label><select id="c-topic" className="input" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}><option value="general">General</option><option value="data_correction">Data correction</option><option value="partnership">Brand / retailer partnership</option><option value="privacy">Privacy / grievance</option><option value="press">Press</option></select></div>
      <div><label className="label" htmlFor="c-msg">Message</label><textarea id="c-msg" className="input min-h-36" required minLength={10} maxLength={5000} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></div>
      {error && <p className="text-sm text-bad" role="alert">{error}</p>}
      <button disabled={pending} className="btn-primary">{pending ? "Sending…" : "Send message"}</button>
    </form>
  );
}
