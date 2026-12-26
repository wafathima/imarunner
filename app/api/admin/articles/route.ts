import { ApiError, authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { slugify } from "@/lib/format";
import { articleSchema } from "@/lib/admin/articles";
import { getRuleMode } from "@/lib/ingestion/rules";
import { can } from "@/lib/auth/permissions";

export const POST = handler(async (req: Request) => {
  const u = await authorize("content.write");
  const b = await parseBody(req, articleSchema);
  const slug = b.slug || slugify(b.title);
  if (await prisma.article.findUnique({ where: { slug } })) throw new ApiError(409, "slug_taken", "Slug already in use");
  const wantsPublish = b.status === "PUBLISHED" || b.status === "SCHEDULED";
  const ct = b.type === "REVIEW" ? "EXPERT_REVIEW" : b.type === "BUYING_GUIDE" ? "BUYING_GUIDE" : null;
  const needsReview = wantsPublish && ct && (await getRuleMode(ct)) === "EDITORIAL" && !can(u.permissions, "content.publish");
  const status = needsReview ? "DRAFT" : b.status;
  const a = await prisma.article.create({
    data: {
      slug, type: b.type, title: b.title, excerpt: b.excerpt ?? null, bodyMd: b.bodyMd, coverImageUrl: b.coverImageUrl ?? null, seoTitle: b.seoTitle ?? null, seoDescription: b.seoDescription ?? null,
      status, publishAt: b.publishAt ? new Date(b.publishAt) : null, publishedAt: status === "PUBLISHED" ? new Date() : null, isSponsored: b.isSponsored ?? false, generationIds: b.generationIds ?? [], authorId: u.id,
      revisions: { create: { title: b.title, bodyMd: b.bodyMd, editorId: u.id } },
      ...(b.type === "BUYING_GUIDE" ? { buyingGuide: { create: { categoryId: b.categoryId ?? null } } } : {}),
    },
  });
  if (needsReview) await prisma.verificationQueueItem.create({ data: { changeType: ct!, mode: "EDITORIAL", title: `Editorial review: ${a.title}`, entityType: "article", entityId: a.id, proposedData: { articleId: a.id, title: a.title } } });
  await audit(u.id, "article.create", "article", a.id, undefined, { title: b.title, status });
  return ok({ id: a.id, status, sentForEditorialReview: !!needsReview }, 201);
});
