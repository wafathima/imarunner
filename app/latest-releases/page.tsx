import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { cardsWhere } from "@/lib/catalog";
import { appUrl } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { ProductGrid } from "@/components/product-card";
import { Breadcrumbs, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Latest running shoe releases", description: "The newest running shoes and generations, verified and added to I’m a Runner.", alternates: { canonical: "/latest-releases" } };
export const revalidate = 300;

export default async function Latest() {
  const [items, recentlyApproved] = await Promise.all([
    cardsWhere({ releaseStatus: "RELEASED" }, [{ releaseDate: { sort: "desc", nulls: "last" } }, { releaseYear: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }], 24),
    prisma.verificationQueueItem.findMany({ where: { status: "APPROVED", changeType: { in: ["NEW_MODEL", "NEW_GENERATION"] } }, orderBy: { reviewedAt: "desc" }, take: 5 }),
  ]);
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Latest releases" }]} />
      <PageHeader eyebrow="New" title="Latest releases" subtitle="Released generations, newest first. New models enter the catalogue through our discovery pipeline and are verified by an editor before they appear here." />
      {recentlyApproved.length > 0 && <div className="card mb-8 p-4 text-sm"><p className="label">Recently verified by our data team</p><ul className="space-y-1">{recentlyApproved.map((q) => <li key={q.id}>{q.title.replace(/^.*discovered: /, "")} <span className="text-muted">· {formatDate(q.reviewedAt)}</span></li>)}</ul></div>}
      <ProductGrid items={items} />
    </div>
  );
}
