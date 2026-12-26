import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { saleStatus } from "@/lib/sales";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { ModalForm, type Field } from "@/components/admin-ui";
import { Badge } from "@/components/ui";
export const metadata = { title: "Sale events" };
export default async function SalesAdmin() {
  await requirePermission("content.write");
  const [events, retailers] = await Promise.all([prisma.saleEvent.findMany({ orderBy: { name: "asc" } }), prisma.retailer.findMany({ orderBy: { name: "asc" } })]);
  const fields: Field[] = [
    { name: "name", label: "Sale name", type: "text", required: true },
    { name: "retailerId", label: "Retailer", type: "select", options: retailers.map((r) => [r.id, r.name]) },
    { name: "startsAt", label: "Starts (as announced by retailer)", type: "datetime-local" },
    { name: "endsAt", label: "Ends", type: "datetime-local" },
    { name: "photo", label: "Header photo", type: "select", options: ["road", "trail", "long-run", "track", "wet-road", "sunset", "stairs", "lacing", "hero-dawn-run"].map((p) => [p, p]) },
    { name: "isActive", label: "Show on site", type: "checkbox" },
    { name: "description", label: "Description", type: "textarea", required: true },
    { name: "tips", label: "Shopping tips", type: "textarea" },
  ];
  const local = (d: Date | null) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");
  return (
    <div className="space-y-6">
      <AdminHeader title="Sale events" subtitle="Add dates only once the retailer officially announces them. Pages show “Dates announced by the retailer” until then." actions={<ModalForm title="New sale event" trigger="+ Sale event" url="/api/admin/sales" fields={fields} initial={{ isActive: true, photo: "road" }} />} />
      <Panel><Table head={["Sale", "Retailer", "Status", ""]}>
        {events.map((e) => { const st = saleStatus(e); return (
          <tr key={e.id}><td><Link href={`/sales/${e.slug}`} className="font-medium hover:text-accent">{e.name}</Link></td><td className="text-xs">{retailers.find((r) => r.id === e.retailerId)?.name ?? "—"}</td><td><Badge tone={st.tone}>{st.label}</Badge>{!e.isActive && <Badge className="ml-1">hidden</Badge>}</td>
            <td><ModalForm title={`Edit ${e.name}`} trigger="Edit" triggerClass="btn-ghost btn-sm" url={`/api/admin/sales/${e.id}`} method="PUT" fields={fields} initial={{ ...e, startsAt: local(e.startsAt), endsAt: local(e.endsAt) } as unknown as Record<string, unknown>} /></td></tr>
        ); })}
      </Table></Panel>
    </div>
  );
}
