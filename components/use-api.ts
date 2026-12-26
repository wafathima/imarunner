"use client";
import { useState } from "react";

export interface ApiErrorShape { code: string; message: string; details?: { fieldErrors?: Record<string, string[]> } }

export async function api<T = unknown>(url: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(url, {
    method: init.method ?? (init.body ? "POST" : "GET"),
    headers: init.body ? { "Content-Type": "application/json" } : undefined,
    body: init.body ? JSON.stringify(init.body) : undefined,
    credentials: "same-origin",
  });
  const json = await res.json().catch(() => ({ ok: false, error: { code: "bad_response", message: `HTTP ${res.status}` } }));
  if (!res.ok || json.ok === false) {
    const err = json.error as ApiErrorShape;
    const first = err?.details?.fieldErrors ? Object.values(err.details.fieldErrors).flat()[0] : null;
    throw Object.assign(new Error(first ?? err?.message ?? "Request failed"), { code: err?.code, status: res.status });
  }
  return json.data as T;
}

export function useApi() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run<T>(fn: () => Promise<T>): Promise<T | undefined> {
    setPending(true); setError(null);
    try { return await fn(); } catch (e) { setError((e as Error).message); return undefined; } finally { setPending(false); }
  }
  return { pending, error, setError, run };
}
