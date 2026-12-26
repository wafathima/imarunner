import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { QUIZZES, pairSlug } from "@/lib/growth";
import { vsPairs } from "@/lib/vs";
import { publicRunnerHandles } from "@/lib/runner-profile";

export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl();
  const [gens, brands, cats, articles] = await Promise.all([
    prisma.shoeGeneration.findMany({ where: { publishStatus: "PUBLISHED", deletedAt: null }, select: { slug: true, updatedAt: true, lowestPrice: true, images: { orderBy: { position: "asc" }, take: 4, select: { url: true } } } }),
    prisma.brand.findMany({ where: { deletedAt: null, isActive: true }, select: { slug: true, updatedAt: true } }),
    prisma.category.findMany({ select: { slug: true } }),
    prisma.article.findMany({ where: { status: "PUBLISHED", deletedAt: null }, select: { slug: true, updatedAt: true } }),
  ]);
  const [{ rivals, gensPairs }, sales, runners] = await Promise.all([vsPairs(), prisma.saleEvent.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }), publicRunnerHandles()]);
  const statics = ["/vs", "/quiz", "/sales", "/older-model-deals", "/gear", "/instagram", "/advertise", "", "/running-shoes", "/find-shoes", "/compare", "/brands", "/best-running-shoes", "/price-comparison", "/reviews", "/guides", "/ai-shoe-advisor", "/latest-releases", "/upcoming-shoes", "/deals", "/about", "/brand-kit", "/contact", "/privacy", "/terms", "/affiliate-disclosure"];
  return [
    ...statics.map((p) => ({ url: `${base}${p}`, changeFrequency: "daily" as const, priority: p === "" ? 1 : 0.7 })),
    // Shoe pages list their photos too (image sitemap), so they can appear in Google Images
    ...gens.map((g) => ({ url: `${base}/shoe/${g.slug}`, lastModified: g.updatedAt, changeFrequency: "daily" as const, priority: 0.8, ...(g.images.length ? { images: g.images.map((i) => (i.url.startsWith("http") ? i.url : `${base}${i.url}`)) } : {}) })),
    ...gens.filter((g) => g.lowestPrice).map((g) => ({ url: `${base}/price-history/${g.slug}`, lastModified: g.updatedAt, changeFrequency: "daily" as const, priority: 0.5 })),
    ...brands.map((b) => ({ url: `${base}/brands/${b.slug}`, lastModified: b.updatedAt, priority: 0.7 })),
    ...cats.map((c) => ({ url: `${base}/category/${c.slug}`, priority: 0.7 })),
    ...articles.map((a) => ({ url: `${base}/guides/${a.slug}`, lastModified: a.updatedAt, priority: 0.6 })),
    ...[...rivals, ...gensPairs].map((p) => ({ url: `${base}/vs/${pairSlug(p.a, p.b)}`, priority: 0.6 })),
    ...QUIZZES.map((q) => ({ url: `${base}/quiz/${q.slug}`, priority: 0.6 })),
    ...sales.map((s) => ({ url: `${base}/sales/${s.slug}`, lastModified: s.updatedAt, priority: 0.6 })),
    // Opt-in runner profiles with at least one approved review
    ...runners.map((r) => ({ url: `${base}/runners/${r.handle}`, lastModified: r.updatedAt, priority: 0.4 })),
  ];
}
