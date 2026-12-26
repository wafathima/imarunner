import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/format";
import { ArticleEditor } from "@/components/article-editor";
import { Panel, Table } from "@/components/admin-page";
export default async function EditArticle({ params }: { params: Promise<{ id: string }> }) {
  const u = await requirePermission("content.write");
  const a = await prisma.article.findUnique({ where: { id: (await params).id }, include: { buyingGuide: true, revisions: { orderBy: { createdAt: "desc" }, take: 30 } } });
  if (!a) notFound();
  const cats = await prisma.category.findMany({ orderBy: { position: "asc" } });
  const editors = await prisma.user.findMany({ where: { id: { in: a.revisions.map((r) => r.editorId).filter(Boolean) as string[] } }, select: { id: true, name: true, email: true } });
  const local = (d: Date | null) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");
  return (
    <div className="space-y-8">
      <p className="text-sm"><Link href="/admin/content" className="link">← Content</Link> · <a href={`/api/admin/preview?path=/guides/${a.slug}`} className="link">Preview public page</a></p>
      <ArticleEditor canPublish={can(u.permissions, "content.publish")} categories={cats.map((c) => [c.id, c.name])} initial={{ id: a.id, title: a.title, slug: a.slug, type: a.type, excerpt: a.excerpt ?? "", bodyMd: a.bodyMd, coverImageUrl: a.coverImageUrl ?? "", seoTitle: a.seoTitle ?? "", seoDescription: a.seoDescription ?? "", status: a.status, publishAt: local(a.publishAt), isSponsored: a.isSponsored, categoryId: a.buyingGuide?.categoryId ?? "" }} />
      <Panel title={`Revision history (${a.revisions.length})`}>
        <Table head={["Saved", "Editor", "Title", "Length"]}>{a.revisions.map((r) => { const e = editors.find((x) => x.id === r.editorId); return <tr key={r.id}><td className="text-xs">{formatDateTime(r.createdAt)}</td><td className="text-xs">{e?.name ?? e?.email ?? "system"}</td><td className="text-xs">{r.title}</td><td className="text-xs">{r.bodyMd.length.toLocaleString()} chars</td></tr>; })}</Table>
      </Panel>
    </div>
  );
}
