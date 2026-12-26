"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./use-api";
import { useToast } from "./toast";
export function RuleSelect({ changeType, mode, disabled }: { changeType: string; mode: string; disabled: boolean }) {
  const toast = useToast(); const router = useRouter();
  return <select aria-label={`Mode for ${changeType}`} disabled={disabled} defaultValue={mode} className="input w-auto py-1 text-xs" onChange={async (e) => { try { await api("/api/admin/rules", { method: "PUT", body: { changeType, mode: e.target.value } }); toast("Rule updated", "good"); router.refresh(); } catch (err) { toast((err as Error).message, "bad"); } }}><option value="AUTO">Automatic</option><option value="APPROVAL">Approval required</option><option value="EDITORIAL">Editorial review</option></select>;
}
export function SettingInput({ k, value, disabled }: { k: string; value: number; disabled: boolean }) {
  const [v, setV] = useState(String(value)); const toast = useToast();
  return <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); try { await api("/api/admin/settings", { method: "PUT", body: { key: k, value: Number(v) } }); toast("Saved", "good"); } catch (err) { toast((err as Error).message, "bad"); } }}><input aria-label={k} disabled={disabled} className="input w-24 py-1 text-sm" inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} />{!disabled && String(value) !== v && <button className="btn-primary btn-sm">Save</button>}</form>;
}
