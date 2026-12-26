import { prisma } from "@/lib/db";
import { publicWhere } from "@/lib/catalog";
import { OG_SIZE, ogCard } from "@/lib/og";

export const alt = "Running shoe comparison";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ pair: string }> }) {
  const [a, b] = (await params).pair.split("-vs-");
  const gens = a && b ? await prisma.shoeGeneration.findMany({ where: { ...publicWhere, slug: { in: [a, b] } }, select: { slug: true, fullName: true } }) : [];
  const ga = gens.find((g) => g.slug === a), gb = gens.find((g) => g.slug === b);
  if (!ga || !gb) return ogCard({ eyebrow: "I’m a Runner", title: "Comparison not found" });
  return ogCard({ eyebrow: "Head to head", title: `${ga.fullName} vs ${gb.fullName}`, subtitle: "Weight, stack, drop, cushioning and price — which should you buy?" });
}
