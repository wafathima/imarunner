import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { ActionButton } from "@/components/admin-ui";
import { Badge, StatusPill } from "@/components/ui";
export const metadata = { title: "Content" };
export default async function Content() {
  await requirePermission("content.write");
  const [articles, messages, uploads] = await Promise.all([
    prisma.article.findMany({ where: { deletedAt: null }, include: { author: { select: { name: true } }, _count: { select: { revisions: true } } }, orderBy: { updatedAt: "desc" } }),
    prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.auditLog.count({ where: { action: "upload.image" } }),
  ]);
  return (
    <div className="space-y-6">
      <AdminHeader title="Content (CMS)" subtitle={`Reviews, buying guides, comparisons, brand articles, technology explainers, releases, rankings and price guides. ${uploads} images uploaded.`} actions={<Link href="/admin/content/new" className="btn-dark btn-sm">+ New article</Link>} />
      <Panel><Table head={["Title", "Type", "Status", "Author", "Revisions", "Publish", "Updated"]} empty="No articles yet.">
        {articles.map((a) => <tr key={a.id}><td><Link href={`/admin/content/${a.id}`} className="font-medium hover:text-accent">{a.title}</Link>{a.isSponsored && <Badge tone="dark" className="ml-1">sponsored</Badge>}</td><td className="text-xs">{a.type.replace("_", " ").toLowerCase()}</td><td><StatusPill status={a.status} /></td><td className="text-xs">{a.author?.name ?? "I’m a Runner Editorial"}</td><td className="text-xs">{a._count.revisions}</td><td className="text-xs">{a.status === "SCHEDULED" ? formatDateTime(a.publishAt) : formatDateTime(a.publishedAt)}</td><td className="text-xs text-muted">{formatDateTime(a.updatedAt)}</td></tr>)}
      </Table></Panel>
      <Panel title="Contact messages" className="scroll-mt-24"><div id="messages" />
        <Table head={["Received", "From", "Topic", "Message", ""]} empty="No messages.">
          {messages.map((m) => <tr key={m.id}><td className="whitespace-nowrap text-xs">{formatDateTime(m.createdAt)}</td><td className="text-xs">{m.name}<br /><a className="link" href={`mailto:${m.email}`}>{m.email}</a></td><td className="text-xs">{m.topic.replace("_", " ")}</td><td className="max-w-[420px] text-xs">{m.message}</td><td>{m.handled ? <StatusPill status="APPROVED" text="handled" /> : <ActionButton url={`/api/admin/messages/${m.id}`} label="Mark handled" />}</td></tr>)}
        </Table>
      </Panel>
    </div>
  );
}
