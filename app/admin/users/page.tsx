import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { PERMISSIONS, ROLE_NAMES, ROLE_PERMISSIONS } from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/format";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { ActionButton, ModalForm } from "@/components/admin-ui";
import { Pagination, StatusPill } from "@/components/ui";
export const metadata = { title: "Users & roles" };
export default async function Users({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const me = await requirePermission("users.manage");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where = { deletedAt: null, ...(sp.q ? { OR: [{ email: { contains: sp.q, mode: "insensitive" as const } }, { name: { contains: sp.q, mode: "insensitive" as const } }] } : {}) };
  const [users, total, roles] = await Promise.all([
    prisma.user.findMany({ where, include: { role: true, _count: { select: { reviews: true, priceAlerts: true } } }, orderBy: { createdAt: "desc" }, skip: (page - 1) * 50, take: 50 }),
    prisma.user.count({ where }),
    prisma.role.findMany({ include: { _count: { select: { users: true } } } }),
  ]);
  return (
    <div className="space-y-6">
      <AdminHeader title="Users & roles" subtitle="Role-based access control. Changes are audit-logged; disabling a user ends their sessions." />
      <Panel title="Roles & permissions">
        <div className="overflow-x-auto"><table className="table-x text-xs"><thead><tr><th>Permission</th>{Object.keys(ROLE_PERMISSIONS).map((r) => <th key={r} className="text-center">{ROLE_NAMES[r]} ({roles.find((x) => x.key === r)?._count.users ?? 0})</th>)}</tr></thead>
          <tbody>{Object.entries(PERMISSIONS).map(([k, d]) => <tr key={k}><td><span className="font-mono">{k}</span><br /><span className="text-muted">{d}</span></td>{Object.entries(ROLE_PERMISSIONS).map(([r, ps]) => <td key={r} className="text-center">{ps.includes(k as never) ? "✓" : ""}</td>)}</tr>)}</tbody></table></div>
      </Panel>
      <form className="flex gap-2"><input name="q" defaultValue={sp.q} placeholder="Search email or name…" className="input w-72" aria-label="Search users" /><button className="btn-ghost">Search</button></form>
      <Panel title={`${total} users`}><Table head={["User", "Role", "Verified", "Joined", "Last login", "Reviews", "Status", ""]}>
        {users.map((u) => <tr key={u.id}><td className="text-xs"><b>{u.name ?? "—"}</b><br />{u.email}</td><td className="text-xs">{u.role.name}</td><td className="text-xs">{u.emailVerifiedAt ? "✓" : "—"}</td><td className="text-xs">{formatDateTime(u.createdAt)}</td><td className="text-xs">{formatDateTime(u.lastLoginAt)}</td><td className="text-xs">{u._count.reviews}</td><td><StatusPill status={u.disabledAt ? "DISABLED" : "ACTIVE"} text={u.disabledAt ? "disabled" : "active"} /></td>
          <td className="whitespace-nowrap">{u.id !== me.id && <><ModalForm title={`Role for ${u.email}`} trigger="Role" triggerClass="btn-ghost btn-sm" url={`/api/admin/users/${u.id}`} method="PUT" columns={1} fields={[{ name: "roleKey", label: "Role", type: "select", required: true, options: Object.entries(ROLE_NAMES) }]} initial={{ roleKey: u.role.key }} /><ActionButton url={`/api/admin/users/${u.id}`} method="PUT" body={{ disabled: !u.disabledAt }} label={u.disabledAt ? "Enable" : "Disable"} confirm={u.disabledAt ? undefined : "Disable this user and end their sessions?"} className="btn-ghost btn-sm" /></>}</td></tr>)}
      </Table></Panel>
      <Pagination page={page} pages={Math.ceil(total / 50)} hrefFor={(p) => `?page=${p}${sp.q ? `&q=${sp.q}` : ""}`} />
    </div>
  );
}
