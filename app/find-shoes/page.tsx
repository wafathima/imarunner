import type { Metadata } from "next";
import Link from "next/link";
import { filtersFromParams } from "@/lib/catalog";
import { Catalogue } from "@/components/catalogue";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { appUrl } from "@/lib/env";

export const metadata: Metadata = { title: "Advanced running shoe finder", description: "Filter running shoes by weight, heel drop, stack height, cushioning, stability, width, surface, distance, carbon plate and retailer availability.", alternates: { canonical: "/find-shoes" } };

export default async function FindShoes({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = filtersFromParams(await searchParams);
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Shoe finder" }]} />
      <PageHeader eyebrow="Advanced finder" title="Dial in the exact shoe" subtitle={<>Every technical filter in one place. Prefer guided questions? Try the <Link href="/ai-shoe-advisor" className="link">AI shoe advisor</Link>.</>} />
      <Catalogue filters={filters} basePath="/find-shoes" advanced />
    </div>
  );
}
