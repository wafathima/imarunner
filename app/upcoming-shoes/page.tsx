import type { Metadata } from "next";
import { cardsWhere } from "@/lib/catalog";
import { appUrl } from "@/lib/env";
import { ProductGrid } from "@/components/product-card";
import { Breadcrumbs, EmptyState, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Upcoming running shoes", description: "Officially announced running shoes that haven't launched in India yet.", alternates: { canonical: "/upcoming-shoes" } };
export const revalidate = 300;

export default async function Upcoming() {
  const items = await cardsWhere({ releaseStatus: { in: ["ANNOUNCED", "UPCOMING"] } }, [{ releaseDate: { sort: "asc", nulls: "last" } }], 48);
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Upcoming shoes" }]} />
      <PageHeader eyebrow="Coming soon" title="Upcoming running shoes" subtitle="Only officially announced shoes, verified from brand press releases or catalogues. We don't publish rumours as release dates." />
      {items.length ? <ProductGrid items={items} /> : <EmptyState icon="◷" title="No verified upcoming releases right now" body="Upcoming shoes appear here once a brand newsroom or catalogue feed reports an announcement and our editors verify it." />}
    </div>
  );
}
