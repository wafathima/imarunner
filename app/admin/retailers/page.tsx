import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { integrationStatus } from "@/lib/connectors";
import { formatINR, timeAgo } from "@/lib/format";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { ActionButton, ModalForm, type Field } from "@/components/admin-ui";
import { Pagination, StatusPill } from "@/components/ui";
export const metadata = { title: "Retailers & listings" };
const FIELDS: Field[] = [{ name: "name", label: "Retailer name", type: "text", required: true }, { name: "websiteUrl", label: "Website", type: "url", required: true }, { name: "allowedDomains", label: "Allowed link domains (comma separated)", type: "text", required: true, help: "Listing and affiliate URLs outside these domains are rejected." }, { name: "affiliateProgram", label: "Affiliate programme / partnership", type: "text" }, { name: "isActive", label: "Active", type: "checkbox" }];

export default async function Retailers({ searchParams }: { searchParams: Promise<{ status?: string; retailer?: string; page?: string }> }) {
  await requirePermission("retailers.write");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where = { ...(sp.status ? { status: sp.status as never } : {}), ...(sp.retailer ? { retailerId: sp.retailer } : {}) };
  const [retailers, listings, total, gens] = await Promise.all([
    prisma.retailer.findMany({ orderBy: { name: "asc" }, include: { dataSources: true, _count: { select: { listings: true } } } }),
    prisma.retailerListing.findMany({ where, include: { retailer: true, generation: { select: { fullName: true, slug: true } } }, orderBy: { updatedAt: "desc" }, skip: (page - 1) * 40, take: 40 }),
    prisma.retailerListing.count({ where }),
    prisma.shoeGeneration.findMany({ where: { deletedAt: null }, select: { id: true, fullName: true }, orderBy: { fullName: "asc" } }),
  ]);
  const qs = (o: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ ...sp, ...o }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <div className="space-y-6">
      <AdminHeader title="Retailers & listings" subtitle="Retailers are connected through authorised APIs, affiliate feeds or partnerships (see Integrations)." actions={<ModalForm title="Add retailer" trigger="+ Add retailer" url="/api/admin/retailers" fields={FIELDS} initial={{ isActive: true }} />} />
      <Panel><Table head={["Retailer", "Programme", "Integration", "Listings", "Allowed domains", ""]}>
        {retailers.map((r) => { const st = r.dataSources.map(integrationStatus).find((x) => x.state === "CONNECTED") ?? r.dataSources.map(integrationStatus)[0]; return <tr key={r.id}><td className="font-medium"><Link href={qs({ retailer: r.id, page: undefined })} className="hover:text-accent">{r.name}</Link></td><td className="text-xs">{r.affiliateProgram ?? "—"}</td><td>{st ? <StatusPill status={st.state} text={st.label} /> : <StatusPill status="NOT_CONNECTED" text="No integration" />}</td><td className="text-xs">{r._count.listings}</td><td className="max-w-[200px] truncate font-mono text-[11px]">{r.allowedDomains.join(", ")}</td><td><ModalForm title={`Edit ${r.name}`} trigger="Edit" triggerClass="btn-ghost btn-sm" url={`/api/admin/retailers/${r.id}`} method="PUT" fields={FIELDS} initial={{ ...r, allowedDomains: r.allowedDomains.join(", ") }} /></td></tr>; })}
      </Table></Panel>
      <div className="flex flex-wrap gap-1.5 text-xs">{["", "ACTIVE", "PENDING_MATCH", "UNAVAILABLE", "BROKEN_LINK", "REMOVED"].map((s) => <Link key={s} href={qs({ status: s || undefined, page: undefined })} className={`chip ${(sp.status ?? "") === s ? "chip-on" : ""}`}>{s ? s.replace(/_/g, " ").toLowerCase() : "all listings"}</Link>)}</div>
      <Panel title={`${total} listings`}>
        <Table head={["Retailer", "Title", "Matched generation", "Price", "Checked", "Link check", "Status", ""]} empty="No listings. Listings are created by retailer integrations or manual imports.">
          {listings.map((l) => (
            <tr key={l.id}>
              <td className="text-xs">{l.retailer.name}</td>
              <td className="max-w-[240px] truncate text-xs"><a href={l.url} target="_blank" rel="noopener nofollow" className="hover:text-accent">{l.title}</a></td>
              <td className="text-xs">{l.generation ? <Link href={`/shoe/${l.generation.slug}`} className="link">{l.generation.fullName}</Link> : <span className="text-warn">unmatched</span>}</td>
              <td className="text-xs">{l.price ? formatINR(Number(l.price)) : "—"}</td>
              <td className="text-xs text-muted">{timeAgo(l.lastCheckedAt)}</td>
              <td className="text-xs">{l.linkCheckStatus ?? "—"}</td>
              <td><StatusPill status={l.status} /></td>
              <td className="whitespace-nowrap">
                <ModalForm title="Match listing to generation" trigger="Match" triggerClass="btn-ghost btn-sm" url={`/api/admin/listings/${l.id}`} method="PUT" columns={1} fields={[{ name: "generationId", label: "Generation", type: "select", options: gens.map((g) => [g.id, g.fullName]), required: true }]} initial={{ generationId: l.generationId ?? "" }} />
                {l.status !== "REMOVED" && <ActionButton url={`/api/admin/listings/${l.id}`} method="PUT" body={{ status: "REMOVED" }} label="Remove" confirm="Remove this listing from the site?" className="btn-ghost btn-sm text-bad" />}
              </td>
            </tr>
          ))}
        </Table>
      </Panel>
      <Pagination page={page} pages={Math.ceil(total / 40)} hrefFor={(p) => qs({ page: String(p) })} />
    </div>
  );
}
