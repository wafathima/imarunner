import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { formatDateTime, formatINR, num } from "@/lib/format";
import { SPEC_FORM_FIELDS } from "@/lib/admin/spec-fields";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { ActionButton, AdminForm, ModalForm } from "@/components/admin-ui";
import { ProvenanceBadge, StatusPill } from "@/components/ui";
import { ShoePhotoManager } from "@/components/shoe-photo-manager";

export default async function ProductEdit({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("products.write");
  const g = await prisma.shoeGeneration.findUnique({ where: { id: (await params).id }, include: { model: { include: { brand: true, generations: { where: { deletedAt: null }, select: { id: true, name: true } } } }, specification: true, specSources: true, categories: true, images: { orderBy: { position: "asc" } }, listings: { include: { retailer: true } }, specHistory: { orderBy: { changedAt: "desc" }, take: 100 }, variants: true, videos: { orderBy: { position: "asc" } } } });
  if (!g) notFound();
  const [categories, retailers] = await Promise.all([prisma.category.findMany({ orderBy: { position: "asc" } }), prisma.retailer.findMany({ where: { isActive: true }, orderBy: { name: "asc" } })]);
  const s = g.specification;
  const specInitial = s ? { ...s, heelStackMm: num(s.heelStackMm), forefootStackMm: num(s.forefootStackMm), dropMm: num(s.dropMm), origin: "OFFICIAL", verified: false } : { origin: "OFFICIAL", widthOptions: [], surfaces: [], usages: [] };
  return (
    <div className="space-y-6">
      <AdminHeader title={g.fullName} subtitle={<><Link href="/admin/products" className="link">← Products</Link> · <a href={`/api/admin/preview?path=/shoe/${g.slug}`} className="link">View public page</a> · slug <code>{g.slug}</code></>} actions={<><StatusPill status={g.publishStatus} /><ProvenanceBadge origin={g.dataOrigin} status={g.verificationStatus} />{g.publishStatus !== "PUBLISHED" ? <ActionButton url={`/api/admin/products/${g.id}`} method="PUT" body={{ publishStatus: "PUBLISHED" }} label="Publish" className="btn-primary btn-sm" done="Published" /> : <ActionButton url={`/api/admin/products/${g.id}`} method="PUT" body={{ publishStatus: "DRAFT" }} label="Unpublish" done="Unpublished" />}<ActionButton url={`/api/admin/products/${g.id}`} method="DELETE" label="Archive" confirm="Archive this generation? Its history and price records are kept." done="Archived" className="btn-ghost btn-sm text-bad" /></>} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Identity & release"><div className="p-5">
          <AdminForm url={`/api/admin/products/${g.id}`} method="PUT" initial={{ ...g, releaseDate: g.releaseDate?.toISOString().slice(0, 10) ?? "", categoryIds: g.categories.map((c) => c.categoryId) }} fields={[
            { name: "generationLabel", label: "Generation label", type: "text" },
            { name: "releaseYear", label: "Release year", type: "number" },
            { name: "releaseDate", label: "Release date", type: "date" },
            { name: "releaseStatus", label: "Release status", type: "select", options: [["RUMOURED", "Rumoured"], ["ANNOUNCED", "Announced"], ["UPCOMING", "Upcoming"], ["RELEASED", "Released"], ["DISCONTINUED", "Discontinued"]] },
            { name: "gender", label: "Gender", type: "select", options: [["UNISEX", "Unisex"], ["MEN", "Men"], ["WOMEN", "Women"]] },
            { name: "verificationStatus", label: "Verification", type: "select", options: [["VERIFIED", "Verified"], ["PENDING", "Pending"], ["UNVERIFIED", "Unverified"], ["CONFLICT", "Conflict"]] },
            { name: "previousGenerationId", label: "Previous generation", type: "select", options: g.model.generations.filter((x) => x.id !== g.id).map((x) => [x.id, x.name]) },
            { name: "officialUrl", label: "Official URL", type: "url" },
            { name: "isSponsored", label: "Sponsored placement (labelled publicly; never affects rankings)", type: "checkbox" },
            { name: "categoryIds", label: "Categories", type: "multiselect", options: categories.map((c) => [c.id, c.name]) },
            { name: "fitSizing", label: "Fit — sizing (editorial)", type: "select", options: [["RUNS_SMALL", "Runs small — size up"], ["TRUE_TO_SIZE", "True to size"], ["RUNS_LARGE", "Runs large — size down"]] },
            { name: "fitToeBox", label: "Fit — toe box", type: "select", options: [["NARROW", "Narrow"], ["STANDARD", "Standard"], ["ROOMY", "Roomy"]] },
            { name: "fitNotes", label: "Fit notes (from hands-on testing only)", type: "textarea", rows: 3 },
            { name: "description", label: "Description", type: "textarea", rows: 5 },
          ]} />
        </div></Panel>
        <Panel title={`Specifications (v${s?.version ?? 0})`}><div className="p-5">
          <p className="mb-4 text-xs text-muted">Changes are versioned: each changed field gets a history row with previous value, new value, source and approver. This generation's specs are independent from other generations.</p>
          <AdminForm url={`/api/admin/products/${g.id}/spec`} method="PUT" initial={specInitial as Record<string, unknown>} fields={SPEC_FORM_FIELDS} submitLabel="Save specifications" />
        </div></Panel>
      </div>
      <Panel title="Field provenance">
        <Table head={["Field", "Origin", "Verification", "Source", "Recorded"]} empty="No provenance recorded.">
          {g.specSources.map((p) => <tr key={p.id}><td className="text-xs font-medium">{p.field}</td><td><ProvenanceBadge origin={p.origin} /></td><td><StatusPill status={p.verificationStatus === "VERIFIED" ? "APPROVED" : "PENDING"} text={p.verificationStatus.toLowerCase()} /></td><td className="max-w-[260px] truncate text-xs">{p.sourceUrl ? <a href={p.sourceUrl} className="link" target="_blank" rel="noopener nofollow">{p.sourceUrl}</a> : p.note ?? "—"}</td><td className="text-xs text-muted">{formatDateTime(p.recordedAt)}</td></tr>)}
        </Table>
      </Panel>
      <div className="grid gap-6 xl:grid-cols-2">
        <div id="photos" className="scroll-mt-24"><Panel title="Photos (up to 4)" actions={<ModalForm title="Attach a licensed image by URL" trigger="+ Image URL" url={`/api/admin/products/${g.id}/images`} fields={[{ name: "url", label: "Image URL (approved CDN, e.g. Amazon SiteStripe image)", type: "text", required: true }, { name: "credit", label: "Credit", type: "text" }, { name: "licence", label: "Licence / permission", type: "text", required: true, help: "e.g. “Amazon Associates SiteStripe image”" }]} columns={1} />}>
          <ShoePhotoManager generationId={g.id} name={g.fullName} photos={g.images.map((i) => ({ id: i.id, url: i.url, alt: i.alt, credit: i.credit, licence: i.licence }))} />
        </Panel></div>
        <Panel title="Retailer listings" actions={<ModalForm title="Link a retailer product (affiliate link + official image)" trigger="+ Link product" url={`/api/admin/products/${g.id}/links`} columns={1} fields={[
            { name: "retailerId", label: "Retailer", type: "select", required: true, options: retailers.map((r) => [r.id, r.name]) },
            { name: "affiliateUrl", label: "Affiliate link", type: "url", required: true, help: "Amazon: SiteStripe → Text → Short link (amzn.to/…). Flipkart: Affiliate dashboard link with your affid. Must be for this exact generation." },
            { name: "productUrl", label: "Canonical product URL (optional)", type: "url", help: "e.g. https://www.amazon.in/dp/B0XXXXXXX — used to de-duplicate." },
            { name: "imageUrl", label: "Official product image URL (optional)", type: "url", help: "Amazon: SiteStripe → Image → copy the image src (m.media-amazon.com). Flipkart: rukminim CDN image from the affiliate feed." },
            { name: "title", label: "Retailer listing title (optional)", type: "text" },
          ]} />}>
          <Table head={["Retailer", "External ID", "Price", "Stock", "Status"]} empty="No listings matched yet.">
            {g.listings.map((l) => <tr key={l.id}><td className="text-xs">{l.retailer.name}</td><td className="font-mono text-xs">{l.externalId}</td><td className="text-xs">{l.price ? formatINR(Number(l.price)) : "—"}</td><td className="text-xs">{l.inStock === null ? "—" : l.inStock ? "In stock" : "Out"}</td><td><StatusPill status={l.status} /></td></tr>)}
          </Table>
        </Panel>
      </div>
      <Panel title={`Videos (${g.videos.length})`} actions={<ModalForm title="Add a review / in-hand video" trigger="+ Video" url={`/api/admin/products/${g.id}/videos`} columns={1} initial={{ kind: "review" }} fields={[
          { name: "url", label: "YouTube URL", type: "url", required: true },
          { name: "title", label: "Title", type: "text", required: true },
          { name: "creator", label: "Creator / channel", type: "text" },
          { name: "kind", label: "Type", type: "select", options: [["review", "Review"], ["inhand", "In-hand / first look"], ["brand", "Official brand video"]] },
        ]} />}>
        {g.videos.length ? <ul className="divide-y divide-line">{g.videos.map((v) => <li key={v.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm"><span><b>{v.title}</b> <span className="text-muted">· {v.kind} · {v.creator ?? "—"}</span></span><ActionButton url={`/api/admin/products/${g.id}/videos?videoId=${v.id}`} method="DELETE" label="Remove" className="text-xs text-bad" /></li>)}</ul> : <p className="p-5 text-sm text-muted">No videos. Embed creators' reviews (with their permission) or your own in-hand videos.</p>}
      </Panel>
      <Panel title="Change history (never overwritten)">
        <Table head={["When", "Entity", "Field", "Previous", "New", "Origin", "Approval"]} empty="No changes recorded.">
          {g.specHistory.map((h) => <tr key={h.id}><td className="whitespace-nowrap text-xs">{formatDateTime(h.changedAt)}</td><td className="text-xs">{h.entityType}</td><td className="text-xs font-medium">{h.field}</td><td className="max-w-[160px] truncate text-xs text-muted">{JSON.stringify(h.previousValue)}</td><td className="max-w-[160px] truncate text-xs">{JSON.stringify(h.newValue)}</td><td><ProvenanceBadge origin={h.origin} /></td><td><StatusPill status={h.approvalStatus} /></td></tr>)}
        </Table>
      </Panel>
    </div>
  );
}
