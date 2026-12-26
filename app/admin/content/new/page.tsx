import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { ArticleEditor } from "@/components/article-editor";
export const metadata = { title: "New article" };
export default async function NewArticle() {
  const u = await requirePermission("content.write");
  const cats = await prisma.category.findMany({ orderBy: { position: "asc" } });
  return (<div><p className="mb-4 text-sm"><Link href="/admin/content" className="link">← Content</Link></p><ArticleEditor canPublish={can(u.permissions, "content.publish")} categories={cats.map((c) => [c.id, c.name])} initial={{ title: "", slug: "", type: "BUYING_GUIDE", excerpt: "", bodyMd: "## Introduction\n\n", coverImageUrl: "", seoTitle: "", seoDescription: "", status: "DRAFT", publishAt: "", isSponsored: false, categoryId: "" }} /></div>);
}
