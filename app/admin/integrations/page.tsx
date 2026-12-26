import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { getConnector, integrationStatus } from "@/lib/connectors";
import { sourceReliability } from "@/lib/admin/metrics";
import { timeAgo } from "@/lib/format";
import { AdminHeader } from "@/components/admin-page";
import { ActionButton, ModalForm, type Field } from "@/components/admin-ui";
import { IntegrationTest } from "@/components/integration-test";
import { Badge, StatusPill } from "@/components/ui";
import { affiliateStatus } from "@/lib/affiliate";

export const metadata = { title: "Integrations" };

const TYPES: [string, string][] = [["BRAND_CATALOG", "Brand catalogue"], ["RETAILER_API", "Retailer API"], ["AFFILIATE_FEED", "Affiliate feed"], ["PRESS_RSS", "Press releases (RSS)"], ["THIRD_PARTY", "Approved third-party provider"], ["MANUAL", "Manual"]];
const CONNECTORS: [string, string][] = [["PRODUCT_FEED", "Product feed (CSV/JSON)"], ["RSS", "RSS / Atom"], ["AMAZON_PAAPI", "Amazon PA-API 5.0"], ["FLIPKART_AFFILIATE", "Flipkart Affiliate API"], ["MANUAL", "Manual import"]];

export default async function Integrations() {
  const u = await requirePermission("data.view");
  const [sources, schedules, brands, retailers, reliability] = await Promise.all([
    prisma.dataSource.findMany({ orderBy: [{ type: "asc" }, { name: "asc" }], include: { brand: true, retailer: true } }),
    prisma.jobSchedule.findMany(),
    prisma.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.retailer.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    sourceReliability(),
  ]);
  const manage = can(u.permissions, "integrations.manage");
  const fields = (isNew: boolean): Field[] => [
    { name: "name", label: "Source name", type: "text", required: true },
    ...(isNew ? [{ name: "type", label: "Source type", type: "select", options: TYPES, required: true } as Field, { name: "connector", label: "Connector", type: "select", options: CONNECTORS, required: true } as Field] : []),
    { name: "endpoint", label: "API endpoint (where applicable)", type: "url" },
    { name: "authMethod", label: "Authentication method", type: "select", options: [["none", "None"], ["header_token", "Header token"], ["aws_sigv4", "AWS SigV4"], ["basic", "Basic auth"], ["manual", "Manual"]], required: true },
    { name: "rateLimitPerMinute", label: "Rate limit (requests / minute)", type: "number" },
    { name: "brandId", label: "Brand", type: "select", options: brands.map((b) => [b.id, b.name]) },
    { name: "retailerId", label: "Retailer", type: "select", options: retailers.map((r) => [r.id, r.name]) },
    { name: "config", label: "Non-secret configuration (JSON)", type: "json", help: 'Feed: {"url":"https://…","format":"csv","authEnvKey":"FEED_MYNTRA_TOKEN","fieldMap":{…}} · RSS: {"urls":["https://…/rss"]} · Amazon: {"keywords":["running shoes"]}' },
    { name: "enabled", label: "Enabled", type: "checkbox" },
    { name: "isApproved", label: "Terms reviewed — this source authorises automated use", type: "checkbox" },
  ];
  return (
    <div className="space-y-6">
      <AdminHeader title="Data source integrations" subtitle="Authorised APIs, affiliate feeds, brand catalogues and press feeds. Credentials are read from environment variables on the server and never stored in the database or sent to the browser. Status is computed from real configuration and sync results — never assumed." actions={manage && <ModalForm title="Add data source" trigger="+ Add source" url="/api/admin/integrations" fields={fields(true)} initial={{ authMethod: "header_token", rateLimitPerMinute: 30, enabled: true, config: {} }} />} />
      <section className="card p-5">
        <h2 className="font-semibold">Affiliate attribution on “Check price” links</h2>
        <p className="mt-1 text-xs text-muted">Every shoe page links to each retailer's live listing via <code>/go/r/…</code>. Set these environment variables to earn commission on those clicks. Partner IDs never appear in page HTML.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {affiliateStatus().map((a) => <div key={a.slug} className="rounded-2xl border border-line p-3 text-sm"><p className="font-semibold">{a.name}</p><p className="mt-1 font-mono text-[10px] text-muted">{a.envVar}</p><div className="mt-2"><StatusPill status={a.tagged ? "CONNECTED" : "NOT_CONNECTED"} text={a.tagged ? "Tagged" : "Not tagged"} /></div></div>)}
        </div>
      </section>
      <div className="grid gap-4 xl:grid-cols-2">
        {sources.map((s) => {
          const st = integrationStatus(s);
          const c = getConnector(s);
          const rel = reliability.find((r) => r.id === s.id);
          const jobs = [c.capabilities.discovery && s.type !== "BRAND_CATALOG" && "PRODUCT_DISCOVERY", (s.type === "BRAND_CATALOG" || s.type === "PRESS_RSS") && "BRAND_MONITOR", s.retailerId && c.capabilities.offers && "PRICE_SYNC", s.retailerId && c.capabilities.offers && "STOCK_SYNC"].filter(Boolean) as string[];
          return (
            <article key={s.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><h2 className="font-semibold">{s.name}</h2><p className="mt-0.5 text-xs text-muted">{TYPES.find((t) => t[0] === s.type)?.[1]} · {CONNECTORS.find((t) => t[0] === s.connector)?.[1]}{s.brand ? ` · ${s.brand.name}` : ""}{s.retailer ? ` · ${s.retailer.name}` : ""}</p></div>
                <StatusPill status={st.state} text={st.label} />
              </div>
              <p className="mt-2 text-xs text-muted">{st.detail}</p>
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
                <div><dt className="text-muted">Endpoint</dt><dd className="truncate">{s.endpoint ?? ((s.config as { url?: string })?.url ?? "—")}</dd></div>
                <div><dt className="text-muted">Auth method</dt><dd>{s.authMethod}</dd></div>
                <div><dt className="text-muted">Rate limit</dt><dd>{s.rateLimitPerMinute}/min</dd></div>
                <div><dt className="text-muted">Credentials</dt><dd>{[...new Set([...s.credentialEnvKeys, ...c.requiredEnv(s)])].map((k) => <span key={k} className={`mr-1 font-mono ${st.missingEnv.includes(k) ? "text-bad" : "text-good"}`}>{k}{st.missingEnv.includes(k) ? " ✕" : " ✓"}</span>)}{![...s.credentialEnvKeys, ...c.requiredEnv(s)].length && "none required"}</dd></div>
                <div><dt className="text-muted">Sync frequency</dt><dd>{jobs.map((j) => schedules.find((x) => x.jobType === j)?.cron).filter(Boolean).join(" · ") || "manual"}</dd></div>
                <div><dt className="text-muted">Last successful sync</dt><dd>{s.lastSuccessAt ? timeAgo(s.lastSuccessAt) : "never"}</dd></div>
                <div><dt className="text-muted">Reliability (30 d)</dt><dd>{rel?.rate === null || rel === undefined ? "no runs" : `${rel.rate}%`}</dd></div>
                <div className="col-span-2"><dt className="text-muted">Last error</dt><dd className="truncate text-bad" title={s.lastError ?? ""}>{s.lastError ? `${timeAgo(s.lastErrorAt)} — ${s.lastError}` : "—"}</dd></div>
              </dl>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                {!s.isApproved && s.connector !== "MANUAL" && <Badge tone="warn">Terms approval required</Badge>}
                {manage && <ModalForm title={`Configure: ${s.name}`} trigger="Configure" triggerClass="btn-ghost btn-sm" url={`/api/admin/integrations/${s.id}`} method="PUT" fields={fields(false)} initial={{ ...s, config: s.config }} />}
                {manage && s.connector !== "MANUAL" && <IntegrationTest id={s.id} />}
                {can(u.permissions, "jobs.run") && jobs.map((j) => <ActionButton key={j} url="/api/admin/jobs/run" body={{ jobType: j, dataSourceId: s.id }} label={`Run ${j.replace(/_/g, " ").toLowerCase()}`} done="Queued" />)}
                <a href={`/admin/jobs?source=${s.id}`} className="ml-auto text-xs text-accent">Error logs & runs →</a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
