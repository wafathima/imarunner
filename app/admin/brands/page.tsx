import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { ModalForm, type Field } from "@/components/admin-ui";
import { StatusPill } from "@/components/ui";
export const metadata = { title: "Brands" };
const FIELDS: Field[] = [
  { name: "name", label: "Brand name", type: "text", required: true }, { name: "country", label: "Country", type: "text" }, { name: "foundedYear", label: "Founded", type: "number" },
  { name: "officialUrl", label: "Official website", type: "url" }, { name: "accentColor", label: "Accent colour (#hex)", type: "text" }, { name: "isActive", label: "Active", type: "checkbox" },
  { name: "description", label: "Description", type: "textarea" },
];
export default async function Brands() {
  await requirePermission("brands.write");
  const brands = await prisma.brand.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { models: true, dataSources: true } } } });
  return (
    <div className="space-y-6">
      <AdminHeader title="Brands" subtitle="Add brands at any time. Brand logos are not copied; brands are shown as wordmarks." actions={<ModalForm title="Add brand" trigger="+ Add brand" url="/api/admin/brands" fields={FIELDS} initial={{ isActive: true }} />} />
      <Panel><Table head={["Brand", "Country", "Models", "Data sources", "Status", ""]}>
        {brands.map((b) => <tr key={b.id}><td><Link href={`/brands/${b.slug}`} className="font-medium hover:text-accent">{b.name}</Link></td><td className="text-xs">{b.country ?? "—"}</td><td className="text-xs">{b._count.models}</td><td className="text-xs">{b._count.dataSources}</td><td><StatusPill status={b.isActive ? "ACTIVE" : "DISABLED"} text={b.isActive ? "active" : "inactive"} /></td><td><ModalForm title={`Edit ${b.name}`} trigger="Edit" triggerClass="btn-ghost btn-sm" url={`/api/admin/brands/${b.id}`} method="PUT" fields={FIELDS} initial={b as unknown as Record<string, unknown>} /></td></tr>)}
      </Table></Panel>
    </div>
  );
}
