import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { ProvenanceBadge, StatusPill } from "@/components/ui";
export const metadata = { title: "Specifications" };
export default async function Specs({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  await requirePermission("specs.write");
  const sp = await searchParams;
  const [missing, history, demoFields] = await Promise.all([
    prisma.shoeGeneration.findMany({ where: { deletedAt: null, OR: [{ specification: null }, { specification: { weightGrams: null } }, { specification: { dropMm: null } }, { specification: { heelStackMm: null } }] }, include: { specification: true, model: { include: { brand: true } } }, orderBy: { fullName: "asc" }, take: sp.filter === "missing" ? 500 : 15 }),
    prisma.specificationHistory.findMany({ where: { entityType: "specification" }, include: { generation: { select: { fullName: true, id: true } } }, orderBy: { changedAt: "desc" }, take: 60 }),
    prisma.specificationSource.count({ where: { origin: "DEMO_SEED" } }),
  ]);
  return (
    <div className="space-y-6">
      <AdminHeader title="Specifications" subtitle={<>Specifications are versioned per generation. <b>{demoFields}</b> field values are still demo-seed values awaiting verification against official sources.</>} />
      <Panel title={`Missing key specifications (${missing.length}${sp.filter === "missing" ? "" : "+ shown"})`} actions={sp.filter !== "missing" && <Link href="?filter=missing" className="text-xs text-accent">Show all →</Link>}>
        <Table head={["Generation", "Weight", "Drop", "Heel stack", ""]}>
          {missing.map((g) => <tr key={g.id}><td className="font-medium">{g.fullName}</td>{(["weightGrams", "dropMm", "heelStackMm"] as const).map((f) => <td key={f} className="text-xs">{g.specification?.[f] != null ? String(g.specification[f]) : <span className="text-warn">missing</span>}</td>)}<td><Link href={`/admin/products/${g.id}`} className="btn-ghost btn-sm">Edit specs</Link></td></tr>)}
        </Table>
      </Panel>
      <Panel title="Specification change history" actions={<Link href="/admin/approvals?type=SPEC_CHANGE" className="text-xs text-accent">Pending spec changes →</Link>}>
        <Table head={["When", "Generation", "Field", "Previous", "New", "Source", "Status"]} empty="No specification changes yet.">
          {history.map((h) => <tr key={h.id}><td className="whitespace-nowrap text-xs">{formatDateTime(h.changedAt)}</td><td className="text-xs">{h.generation ? <Link href={`/admin/products/${h.generation.id}`} className="hover:text-accent">{h.generation.fullName}</Link> : "—"}</td><td className="text-xs font-medium">{h.field}</td><td className="text-xs text-muted line-through">{JSON.stringify(h.previousValue)}</td><td className="text-xs">{JSON.stringify(h.newValue)}</td><td><ProvenanceBadge origin={h.origin} /></td><td><StatusPill status={h.approvalStatus} /></td></tr>)}
        </Table>
      </Panel>
    </div>
  );
}
