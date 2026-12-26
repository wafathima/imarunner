import { getGenerationBySlug } from "@/lib/catalog";
import { formatINR, label, num } from "@/lib/format";
import { OG_SIZE, ogCard } from "@/lib/og";

export const alt = "Running shoe specs and price";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const g = await getGenerationBySlug((await params).slug);
  if (!g || g.publishStatus !== "PUBLISHED") return ogCard({ eyebrow: "I’m a Runner", title: "Running shoe not found" });
  const s = g.specification;
  const facts = [
    s?.weightGrams ? `${s.weightGrams} g` : null,
    s?.dropMm != null ? `${num(s.dropMm)} mm drop` : null,
    s?.heelStackMm != null ? `${num(s.heelStackMm)} mm stack` : null,
    g.lowestPrice ? `from ${formatINR(Number(g.lowestPrice))}` : s?.cushioning ? `${label(s.cushioning)} cushioning` : null,
  ].filter((x): x is string => !!x);
  return ogCard({ eyebrow: g.model.brand.name, title: g.fullName, subtitle: "Specs with sources, price in India & reviews", facts, accent: g.model.brand.accentColor });
}
