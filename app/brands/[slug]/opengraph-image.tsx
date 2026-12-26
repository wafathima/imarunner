import { prisma } from "@/lib/db";
import { publicWhere } from "@/lib/catalog";
import { OG_SIZE, ogCard } from "@/lib/og";

export const alt = "Running shoe brand on I’m a Runner";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const b = await prisma.brand.findFirst({ where: { slug: (await params).slug, deletedAt: null } });
  if (!b) return ogCard({ eyebrow: "I’m a Runner", title: "Brand not found" });
  const n = await prisma.shoeGeneration.count({ where: { ...publicWhere, model: { brandId: b.id } } });
  return ogCard({ eyebrow: "Brand", title: `${b.name} running shoes`, subtitle: "Every model, compared — specs, prices in India and guides", facts: [`${n} model${n === 1 ? "" : "s"}`, ...(b.country ? [b.country] : [])], accent: b.accentColor });
}
