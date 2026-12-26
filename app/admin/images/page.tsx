import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { affiliateSearchUrl, affiliateStatus } from "@/lib/affiliate";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { ModalForm } from "@/components/admin-ui";
import { BulkImageImport } from "@/components/bulk-image-import";
import { BulkPhotoUpload } from "@/components/bulk-photo-upload";
import { Stat, StatusPill } from "@/components/ui";

import { MAX_SHOE_PHOTOS } from "@/lib/shoe-photos";

export const metadata = { title: "Product photos" };

const VIEWS = [["needs", "Needs photos"], ["none", "No photos"], ["partial", "1–3 photos"], ["complete", "Complete (4/4)"], ["all", "All shoes"]] as const;
type View = (typeof VIEWS)[number][0];

export default async function Images({ searchParams }: { searchParams: Promise<{ brand?: string; show?: string }> }) {
  await requirePermission("retailers.write");
  const sp = await searchParams;
  const brandFilter = sp.brand;
  const view: View = (VIEWS.find(([k]) => k === sp.show)?.[0] ?? "needs");
  const [gens, retailers, brands] = await Promise.all([
    prisma.shoeGeneration.findMany({ where: { publishStatus: "PUBLISHED", deletedAt: null }, select: { id: true, slug: true, fullName: true, releaseYear: true, model: { select: { brand: { select: { slug: true } } } }, images: { orderBy: { position: "asc" }, select: { id: true, url: true, alt: true } }, listings: { where: { status: "ACTIVE", imageUrl: { not: null } }, select: { id: true }, take: 1 } }, orderBy: [{ popularityScore: "desc" }, { releaseYear: { sort: "desc", nulls: "last" } }] }),
    prisma.retailer.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.brand.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } }),
  ]);
  const complete = gens.filter((g) => g.images.length >= MAX_SHOE_PHOTOS).length;
  const none = gens.filter((g) => g.images.length === 0).length;
  const partial = gens.length - complete - none;
  const totalPhotos = gens.reduce((n, g) => n + g.images.length, 0);
  const match = (n: number) => view === "all" ? true : view === "complete" ? n >= MAX_SHOE_PHOTOS : view === "none" ? n === 0 : view === "partial" ? n > 0 && n < MAX_SHOE_PHOTOS : n < MAX_SHOE_PHOTOS;
  const rows = gens.filter((g) => match(g.images.length) && (!brandFilter || g.model.brand.slug === brandFilter));
  const amazon = retailers.find((r) => r.slug === "amazon-in");
  const tags = affiliateStatus();
  const href = (o: { show?: string; brand?: string | null }) => { const q = new URLSearchParams(); const sh = o.show ?? view; const br = o.brand === undefined ? brandFilter : o.brand; if (sh !== "needs") q.set("show", sh); if (br) q.set("brand", br); const t = q.toString(); return `/admin/images${t ? `?${t}` : ""}`; };
  return (
    <div className="space-y-6">
      <AdminHeader title="Product photos" subtitle={<>Every shoe can have up to {MAX_SHOE_PHOTOS} photos: side view (main), other side, top view and outsole. Use only photos you took yourself, brand press-kit images, or images from an approved retailer affiliate feed (Amazon SiteStripe, Flipkart affiliate feed). Copying photos from brand or shop websites any other way breaks copyright and the affiliate agreements.</>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={`Complete (${MAX_SHOE_PHOTOS}/${MAX_SHOE_PHOTOS})`} value={`${complete} / ${gens.length}`} tone={complete === gens.length ? "good" : "warn"} />
        <Stat label="Some photos (1–3)" value={partial} tone={partial ? "warn" : "good"} />
        <Stat label="No photos yet" value={none} tone={none ? "bad" : "good"} />
        <Stat label="Photos on the site" value={`${totalPhotos} / ${gens.length * MAX_SHOE_PHOTOS}`} hint="target: 4 per shoe" />
      </div>
      <Panel title="How to fill a shoe's 4 photos">
        <ol className="list-decimal space-y-1.5 px-10 py-4 text-sm">
          <li>Click <b>Manage photos</b> next to the shoe. You get four slots: side view (main), other side, top view, outsole.</li>
          <li>Choose the photo source (own photo, brand press kit, retailer feed), tick the permission box, then select up to 4 files at once or drag them in. Big phone photos are resized automatically.</li>
          <li>Drag the photos (or use the arrows) to change the order. <b>Make main</b> sets the photo used on cards, search results and social shares.</li>
          <li>Using Amazon? Click <b>Find on Amazon</b>, open the exact model, copy the SiteStripe short link and image URL, then <b>Add link + photo</b>.</li>
        </ol>
      </Panel>
      <Panel title="Bulk photo upload (many shoes at once)"><BulkPhotoUpload shoes={gens.map((g) => ({ id: g.id, slug: g.slug, name: g.fullName, count: g.images.length }))} /></Panel>
      <Panel title="Bulk import (retailer links + images)"><div className="p-5"><BulkImageImport /></div></Panel>
      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5 text-xs">{VIEWS.map(([k, l]) => <Link key={k} href={href({ show: k })} className={`chip ${view === k ? "chip-on" : ""}`}>{l}</Link>)}</div>
        <div className="flex flex-wrap gap-1.5 text-xs"><Link href={href({ brand: null })} className={`chip ${!brandFilter ? "chip-on" : ""}`}>All brands</Link>{brands.map((b) => <Link key={b.id} href={href({ brand: b.slug })} className={`chip ${brandFilter === b.slug ? "chip-on" : ""}`}>{b.name}</Link>)}</div>
      </div>
      <Panel title={`${rows.length} shoe${rows.length === 1 ? "" : "s"} · ${VIEWS.find(([k]) => k === view)![1].toLowerCase()}${brandFilter ? " (filtered)" : ""}`}>
        <Table head={["Shoe", "Photos", "Find", ""]} empty={view === "complete" ? "No shoe has all 4 photos yet." : "Nothing here: every shoe in this view has 4 photos."}>
          {rows.map((g) => (
            <tr key={g.id}>
              <td><Link href={`/admin/products/${g.id}`} className="font-medium hover:text-accent">{g.fullName}</Link><p className="font-mono text-[10px] text-muted">{g.slug}{g.releaseYear ? ` · ${g.releaseYear}` : ""}{g.listings.length ? " · has retailer image" : ""}</p></td>
              <td>
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: MAX_SHOE_PHOTOS }, (_, i) => g.images[i]
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img key={i} src={g.images[i].url} alt="" loading="lazy" className={`h-9 w-9 rounded-lg border bg-elevated object-contain ${i === 0 ? "border-accent" : "border-line"}`} />
                    : <span key={i} aria-hidden className="h-9 w-9 rounded-lg border border-dashed border-line" />)}
                  <span className={`ml-1 text-xs font-semibold ${g.images.length >= MAX_SHOE_PHOTOS ? "text-good" : g.images.length ? "text-warn" : "text-bad"}`}>{g.images.length}/{MAX_SHOE_PHOTOS}</span>
                </div>
              </td>
              <td className="whitespace-nowrap text-xs">
                <a className="chip" href={affiliateSearchUrl("amazon-in", g.fullName) ?? "#"} target="_blank" rel="noopener">Find on Amazon</a>{" "}
                <a className="chip" href={affiliateSearchUrl("flipkart", g.fullName) ?? "#"} target="_blank" rel="noopener">Flipkart</a>
              </td>
              <td className="whitespace-nowrap">
                <Link href={`/admin/products/${g.id}#photos`} className="btn-primary btn-sm mr-1.5">Manage photos</Link>
                <ModalForm title={`Retailer link & photo — ${g.fullName}`} trigger="Add link + photo" triggerClass="btn-ghost btn-sm" url={`/api/admin/products/${g.id}/links`} columns={1} initial={{ retailerId: amazon?.id ?? "" }} fields={[
                  { name: "retailerId", label: "Retailer", type: "select", required: true, options: retailers.map((r) => [r.id, r.name]) },
                  { name: "affiliateUrl", label: "Affiliate link (SiteStripe short link / Flipkart affiliate link)", type: "url", required: true },
                  { name: "imageUrl", label: "Official image URL (m.media-amazon.com / rukminim*.flixcart.com)", type: "url", required: true },
                  { name: "productUrl", label: "Product page URL (optional, e.g. amazon.in/dp/ASIN)", type: "url" },
                ]} />
              </td>
            </tr>
          ))}
        </Table>
      </Panel>
      <p className="text-xs text-muted">Status of retailer tags: {tags.map((t) => <span key={t.slug} className="mr-2"><StatusPill status={t.tagged ? "CONNECTED" : "NOT_CONNECTED"} text={`${t.name}: ${t.tagged ? "tagged" : "not tagged"}`} /></span>)}</p>
    </div>
  );
}
