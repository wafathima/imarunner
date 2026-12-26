import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { ActionButton, ModalForm, type Field } from "@/components/admin-ui";
import { StatusPill } from "@/components/ui";
export const metadata = { title: "Sponsored placements" };
export default async function Placements() {
  await requirePermission("settings.manage");
  const [rows, gens] = await Promise.all([prisma.placement.findMany({ orderBy: { startsAt: "desc" } }), prisma.shoeGeneration.findMany({ where: { publishStatus: "PUBLISHED", deletedAt: null }, select: { id: true, fullName: true }, orderBy: { fullName: "asc" } })]);
  const name = new Map(gens.map((g) => [g.id, g.fullName]));
  const fields: Field[] = [
    { name: "slot", label: "Slot", type: "select", required: true, options: [["homepage_featured", "Homepage — Featured row"], ["category_banner", "Category pages — Featured"]] },
    { name: "generationId", label: "Shoe", type: "select", required: true, options: gens.map((g) => [g.id, g.fullName]) },
    { name: "sponsorName", label: "Sponsor", type: "text", required: true },
    { name: "label", label: "Public label", type: "text", required: true, help: "Must make the paid nature clear, e.g. “Sponsored”." },
    { name: "startsAt", label: "Starts", type: "datetime-local", required: true },
    { name: "endsAt", label: "Ends", type: "datetime-local", required: true },
    { name: "isActive", label: "Active", type: "checkbox" },
  ];
  const now = Date.now();
  return (
    <div className="space-y-6">
      <AdminHeader title="Sponsored placements" subtitle="Paid spots are always labelled and shown in their own row. They never change search ranking, comparisons, best lists or AI advisor results." actions={<ModalForm title="New placement" trigger="+ Placement" url="/api/admin/placements" fields={fields} initial={{ label: "Sponsored", isActive: true, slot: "homepage_featured" }} />} />
      <Panel><Table head={["Shoe", "Slot", "Sponsor", "Window", "Status", ""]} empty="No placements yet.">
        {rows.map((p) => {
          const live = p.isActive && p.startsAt.getTime() <= now && p.endsAt.getTime() >= now;
          return <tr key={p.id}><td className="text-sm font-medium">{name.get(p.generationId ?? "") ?? "—"}</td><td className="text-xs">{p.slot.replace("_", " ")}</td><td className="text-xs">{p.sponsorName} · “{p.label}”</td><td className="whitespace-nowrap text-xs">{formatDateTime(p.startsAt)} → {formatDateTime(p.endsAt)}</td><td><StatusPill status={live ? "ACTIVE" : p.isActive ? "SCHEDULED" : "DISABLED"} text={live ? "live" : p.isActive ? (p.startsAt.getTime() > now ? "scheduled" : "ended") : "off"} /></td><td><ActionButton url={`/api/admin/placements/${p.id}`} method="DELETE" label="Delete" confirm="Delete this placement?" className="text-xs text-bad" /></td></tr>;
        })}
      </Table></Panel>
    </div>
  );
}
