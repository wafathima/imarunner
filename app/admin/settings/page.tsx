import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { allRules } from "@/lib/ingestion/rules";
import { getSetting, SETTING_DEFAULTS, type SettingKey } from "@/lib/settings";
import { smtpConfigured, googleAuthConfigured, llmConfigured } from "@/lib/env";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { RuleSelect, SettingInput } from "@/components/settings-controls";
import { StatusPill } from "@/components/ui";
export const metadata = { title: "Settings & rules" };
const LABELS: Partial<Record<SettingKey, string>> = {
  "prices.genuineDropMinPct": "Genuine drop: minimum % below trailing median", "prices.majorDropPct": "Major price drop alert threshold (%)", "prices.dropWindowDays": "Trailing window for drop detection (days)",
  "data.staleListingHours": "Price is stale after (hours)", "data.staleGenerationDays": "Unverified generation is outdated after (days)", "discovery.minConfidence": "Min identity confidence for auto-matching (0–1)",
};
export default async function Settings() {
  const u = await requirePermission("data.view");
  const canEdit = can(u.permissions, "settings.manage");
  const rules = await allRules();
  const values = await Promise.all((Object.keys(LABELS) as SettingKey[]).map(async (k) => ({ k, v: await getSetting(k) })));
  const priceRules = await getSetting("prices.rules");
  const env = [["SMTP email", smtpConfigured()], ["Google sign-in", googleAuthConfigured()], ["Anthropic (AI advisor summaries)", llmConfigured()], ["Redis / BullMQ", !!process.env.REDIS_URL], ["PostHog", !!process.env.NEXT_PUBLIC_POSTHOG_KEY], ["Sentry error tracking", !!process.env.SENTRY_DSN], ["S3 object storage", !!process.env.S3_BUCKET]] as const;
  return (
    <div className="space-y-6">
      <AdminHeader title="Settings & publishing rules" subtitle="Automatic updates vs approval vs editorial review — configurable per change type. Suspicious price changes and low-confidence matches always require approval regardless of these rules." />
      <Panel title="Automatic publishing rules">
        <Table head={["Change type", "Description", "Mode", "Last changed"]}>
          {rules.map((r) => <tr key={r.changeType}><td className="text-xs font-semibold">{r.changeType.replace(/_/g, " ").toLowerCase()}</td><td className="text-xs text-muted">{r.description}</td><td><RuleSelect changeType={r.changeType} mode={r.mode} disabled={!canEdit} /></td><td className="text-xs text-muted">{r.updatedAt ? new Date(r.updatedAt).toLocaleString("en-IN") : "default"}</td></tr>)}
        </Table>
      </Panel>
      <Panel title="Data & price intelligence thresholds">
        <ul className="divide-y divide-line">{values.map(({ k, v }) => <li key={k} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"><span>{LABELS[k]}<span className="ml-2 text-xs text-muted">default {String(SETTING_DEFAULTS[k])}</span></span><SettingInput k={k} value={v as number} disabled={!canEdit} /></li>)}</ul>
        <p className="border-t border-line px-5 py-3 text-xs text-muted">Price validation: currencies {priceRules.allowedCurrencies.join(", ")} · floor ₹{priceRules.minPrice} · ceiling ₹{priceRules.maxPrice.toLocaleString("en-IN")} · review drops ≥ {priceRules.suspiciousDropFraction * 100}% or rises ≥ {priceRules.suspiciousRiseFraction * 100}%.</p>
      </Panel>
      <Panel title="Environment integrations (read-only — configured via environment variables)">
        <ul className="divide-y divide-line">{env.map(([l, on]) => <li key={l} className="flex justify-between px-5 py-3 text-sm"><span>{l}</span><StatusPill status={on ? "CONNECTED" : "NOT_CONNECTED"} text={on ? "Configured" : "Not Connected"} /></li>)}</ul>
      </Panel>
    </div>
  );
}
