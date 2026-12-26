"use client";
import { useState } from "react";
import { api, useApi } from "./use-api";

const TOPICS = [["releases", "New shoe releases"], ["deals", "Running shoe deals"], ["price_drops", "Price drops"], ["guides", "Buying guides"]] as const;

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [topics, setTopics] = useState<string[]>(["releases", "deals"]);
  const [done, setDone] = useState(false);
  const { pending, error, run } = useApi();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await run(() => api("/api/newsletter", { body: { email, topics } }));
    if (r !== undefined) setDone(true);
  };
  if (done) return <p className="rounded-2xl bg-white/10 p-4 text-sm">Almost there — check <b>{email}</b> and click the confirmation link to start receiving updates.</p>;
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {TOPICS.map(([k, l]) => (
          <label key={k} className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition ${topics.includes(k) ? "border-white bg-white text-black" : "border-white/30 text-white/80 hover:border-white/60"}`}>
            <input type="checkbox" className="sr-only" checked={topics.includes(k)} onChange={() => setTopics((t) => (t.includes(k) ? t.filter((x) => x !== k) : [...t, k]))} />{l}
          </label>
        ))}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="nl-email" className="sr-only">Email address</label>
        <input id="nl-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="min-w-0 flex-1 rounded-full border border-white/20 bg-white/10 px-5 py-3 text-sm text-white placeholder:text-white/50 outline-none focus:border-white" />
        <button disabled={pending || !topics.length} className="btn bg-white px-6 py-3 text-black hover:bg-white/90">{pending ? "Subscribing…" : "Subscribe"}</button>
      </div>
      {error && <p className="text-sm text-red-300" role="alert">{error}</p>}
      <p className="text-xs text-white/50">Double opt-in. Unsubscribe with one click from any email. We never sell your data.</p>
    </form>
  );
}
