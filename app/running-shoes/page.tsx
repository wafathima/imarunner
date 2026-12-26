import type { Metadata } from "next";
import { filtersFromParams } from "@/lib/catalog";
import { Catalogue } from "@/components/catalogue";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { appUrl } from "@/lib/env";

type P = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: P): Promise<Metadata> {
  const sp = await searchParams;
  const filtered = Object.keys(sp).some((k) => k !== "page");
  return {
    title: sp.q ? `“${sp.q}” — running shoe search` : "All running shoes in India: specs & prices",
    description: "Browse every running shoe generation on I’m a Runner with specifications, verified prices and filters for brand, cushioning, drop, weight and more.",
    alternates: { canonical: "/running-shoes" },
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export default async function RunningShoes({ searchParams }: P) {
  const filters = filtersFromParams(await searchParams);
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Running shoes" }]} />
      <PageHeader eyebrow="Catalogue" title="All running shoes" subtitle="Every generation is its own record — compare Pegasus 40 and 41 side by side, with sourced specifications." />
      <Catalogue filters={filters} basePath="/running-shoes" />
    </div>
  );
}
