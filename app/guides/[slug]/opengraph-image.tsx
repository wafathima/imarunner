import { prisma } from "@/lib/db";
import { OG_SIZE, ogCard } from "@/lib/og";

export const alt = "I’m a Runner running guide";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const a = await prisma.article.findFirst({ where: { slug: (await params).slug, status: "PUBLISHED", deletedAt: null }, select: { title: true, excerpt: true } });
  if (!a) return ogCard({ eyebrow: "I’m a Runner", title: "Guide not found" });
  return ogCard({ eyebrow: "Running guide", title: a.title, subtitle: a.excerpt ?? undefined });
}
