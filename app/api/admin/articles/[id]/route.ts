import { ApiError, authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { can } from "@/lib/auth/permissions";
import { articleSchema } from "@/lib/admin/articles";

/** PUT — every save stores a revision; publishing requires content.publish. */
export const PUT = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("content.write");
  const { id } = await params;
  const b = await parseBody(req, articleSchema.partial());
  const before = await prisma.article.findUnique({ where: { id } });
  if (!before) throw new ApiError(404, "not_found", "Article not found");
  if ((b.status === "PUBLISHED" || b.status === "SCHEDULED") && before.status !== b.status && !can(u.permissions, "content.publish")) throw new ApiError(403, "forbidden", "Publishing requires content.publish");
  if (b.slug && b.slug !== before.slug && (await prisma.article.findUnique({ where: { slug: b.slug } }))) throw new ApiError(409, "slug_taken", "Slug already in use");
  const { categoryId, publishAt, ...rest } = b;
  const a = await prisma.article.update({
    where: { id },
    data: { ...rest, slug: rest.slug || undefined, publishAt: publishAt === undefined ? undefined : publishAt ? new Date(publishAt) : null, publishedAt: b.status === "PUBLISHED" && before.status !== "PUBLISHED" ? new Date() : undefined },
  });
  if (b.title !== undefined || b.bodyMd !== undefined) await prisma.articleRevision.create({ data: { articleId: id, title: a.title, bodyMd: a.bodyMd, editorId: u.id } });
  if (a.type === "BUYING_GUIDE" && categoryId !== undefined) await prisma.buyingGuide.upsert({ where: { articleId: id }, create: { articleId: id, categoryId }, update: { categoryId } });
  await audit(u.id, "article.update", "article", id, { status: before.status, title: before.title }, { status: a.status, title: a.title });
  return ok({ id });
});

export const DELETE = handler(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("content.publish");
  const { id } = await params;
  await prisma.article.update({ where: { id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
  await audit(u.id, "article.delete", "article", id);
  return ok({ deleted: true });
});
