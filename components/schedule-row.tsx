"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./use-api";
import { useToast } from "./toast";

export function ScheduleEditor({ s, canEdit }: { s: { jobType: string; cron: string; enabled: boolean; maxAttempts: number; backoffMs: number }; canEdit: boolean }) {
  const [v, setV] = useState(s);
  const [pending, setPending] = useState(false);
  const toast = useToast();
  const router = useRouter();
  const dirty = JSON.stringify(v) !== JSON.stringify(s);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input aria-label="Cron" disabled={!canEdit} className="input w-36 py-1 font-mono text-xs" value={v.cron} onChange={(e) => setV({ ...v, cron: e.target.value })} />
      <label className="text-xs">Retries <input aria-label="Max attempts" disabled={!canEdit} type="number" min={1} max={10} className="input w-14 py-1 text-xs" value={v.maxAttempts} onChange={(e) => setV({ ...v, maxAttempts: Number(e.target.value) })} /></label>
      <label className="flex items-center gap-1 text-xs"><input type="checkbox" disabled={!canEdit} checked={v.enabled} onChange={(e) => setV({ ...v, enabled: e.target.checked })} />on</label>
      {canEdit && dirty && <button disabled={pending} className="btn-primary btn-sm" onClick={async () => { setPending(true); try { await api(`/api/admin/schedules/${s.jobType}`, { method: "PUT", body: { cron: v.cron, enabled: v.enabled, maxAttempts: v.maxAttempts, backoffMs: v.backoffMs } }); toast("Schedule saved", "good"); router.refresh(); } catch (e) { toast((e as Error).message, "bad"); } finally { setPending(false); } }}>Save</button>}
    </div>
  );
}
