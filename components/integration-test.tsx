"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./use-api";
export function IntegrationTest({ id }: { id: string }) {
  const [state, setState] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  return (
    <span className="inline-flex items-center gap-2">
      <button className="btn-ghost btn-sm" disabled={pending} onClick={async () => { setPending(true); try { setState(await api(`/api/admin/integrations/${id}/test`, { method: "POST", body: {} })); router.refresh(); } catch (e) { setState({ ok: false, message: (e as Error).message }); } finally { setPending(false); } }}>{pending ? "Testing…" : "Test connection"}</button>
      {state && <span className={`max-w-[260px] truncate text-xs ${state.ok ? "text-good" : "text-bad"}`} title={state.message}>{state.ok ? "✓" : "✕"} {state.message}</span>}
    </span>
  );
}
