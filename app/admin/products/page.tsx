import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { formatINR, timeAgo } from "@/lib/format";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { ModalForm } from "@/components/admin-ui";
import { Pagination, ProvenanceBadge, StatusPill } from "@/components/ui";

export const metadata = { title: "Products" };

export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; verification?: string; brand?: string; page?: string }> }) {
  await requirePermission("products.write");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where = {
    deletedAt: null,
    ...(sp.q ? { fullName: { contains: sp.q, mode: "insensitive" as const } } : {}),
    ...(sp.status ? { publishStatus: sp.status as never } : {}),
    ...(sp.verification ? { verificationStatus: { in: sp.verification === "PENDING" ? ["PENDING", "UNVERIFIED"] : [sp.verification] } as never } : {}),
    ...(sp.brand ? { model: { brand: { slug: sp.brand } } } : {}),
  };
  const [rows, total, brands, models, categories] = await Promise.all([
    prisma.shoeGeneration.findMany({ where, include: { model: { include: { brand: true } }, _count: { select: { listings: true, reviews: true } } }, orderBy: [{ updatedAt: "desc" }], skip: (page - 1) * 50, take: 50 }),
    prisma.shoeGeneration.count({ where }),
    prisma.brand.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } }),
    prisma.shoeModel.findMany({ where: { deletedAt: null }, include: { brand: true }, orderBy: [{ brand: { name: "asc" } }, { name: "asc" }] }),
    prisma.category.findMany({ orderBy: { position: "asc" } }),
  ]);
  const qs = (o: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ ...sp, ...o }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <div className="space-y-6">
      <AdminHeader title="Products & generations" subtitle="Each generation is an independent record. New generations never overwrite previous ones; link them via “previous generation”." actions={
        <ModalForm title="Add shoe generation" trigger="+ Add generation" url="/api/admin/products" redirectTo="/admin/products/:id" fields={[
          { name: "modelId", label: "Existing model", type: "select", options: models.map((m) => [m.id, `${m.brand.name} ${m.name}`]), help: "Or choose a brand and type a new model name below." },
          { name: "brandId", label: "Brand (for a new model)", type: "select", options: brands.map((b) => [b.id, b.name]) },
          { name: "newModelName", label: "New model name", type: "text", placeholder: "e.g. Pegasus" },
          { name: "generationLabel", label: "Generation", type: "text", placeholder: "41, v14, 3" },
          { name: "releaseDate", label: "Release date", type: "date" },
          { name: "releaseStatus", label: "Release status", type: "select", options: [["RELEASED", "Released"], ["ANNOUNCED", "Announced"], ["UPCOMING", "Upcoming"], ["DISCONTINUED", "Discontinued"]] },
          { name: "gender", label: "Gender", type: "select", options: [["UNISEX", "Unisex"], ["MEN", "Men"], ["WOMEN", "Women"]] },
          { name: "officialUrl", label: "Official product URL", type: "url" },
          { name: "categoryIds", label: "Categories", type: "multiselect", options: categories.map((c) => [c.id, c.name]) },
          { name: "description", label: "Description (verified facts only)", type: "textarea" },
        ]} initial={{ releaseStatus: "RELEASED", gender: "UNISEX" }} />
      } />
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Search generations…" className="input w-64" aria-label="Search" />
        <select name="brand" defaultValue={sp.brand ?? ""} className="input w-auto" aria-label="Brand"><option value="">All brands</option>{brands.map((b) => <option key={b.id} value={b.slug}>{b.name}</option>)}</select>
        <select name="status" defaultValue={sp.status ?? ""} className="input w-auto" aria-label="Publish status"><option value="">Any status</option><option>PUBLISHED</option><option>DRAFT</option><option>ARCHIVED</option></select>
        <select name="verification" defaultValue={sp.verification ?? ""} className="input w-auto" aria-label="Verification"><option value="">Any verification</option><option value="VERIFIED">Verified</option><option value="PENDING">Pending / unverified</option><option value="CONFLICT">Conflict</option></select>
        <button className="btn-ghost">Filter</button>
      </form>
      <Panel title={`${total} generations`}>
        <Table head={["Generation", "Brand", "Year", "Status", "Data", "Lowest price", "Listings", "Reviews", "Updated"]}>
          {rows.map((g) => (
            <tr key={g.id}>
              <td><Link href={`/admin/products/${g.id}`} className="font-medium hover:text-accent">{g.name}</Link></td>
              <td className="text-xs">{g.model.brand.name}</td><td className="text-xs">{g.releaseYear ?? "—"}</td>
              <td><StatusPill status={g.publishStatus} /></td>
              <td><ProvenanceBadge origin={g.dataOrigin} status={g.verificationStatus} /></td>
              <td className="text-xs">{g.lowestPrice ? formatINR(Number(g.lowestPrice)) : "—"}</td>
              <td className="text-xs">{g._count.listings}</td><td className="text-xs">{g._count.reviews}</td><td className="text-xs text-muted">{timeAgo(g.updatedAt)}</td>
            </tr>
          ))}
        </Table>
      </Panel>
      <Pagination page={page} pages={Math.ceil(total / 50)} hrefFor={(p) => qs({ page: String(p) })} />
    </div>
  );
}
