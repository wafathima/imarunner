import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { appUrl } from "@/lib/env";
import { AdminHeader, Panel, Table } from "@/components/admin-page";
import { Stat, StatusPill } from "@/components/ui";
import { ActionButton } from "@/components/admin-ui";
import { indexNowKey, indexNowReady } from "@/lib/indexnow";
export const metadata = { title: "SEO" };
export default async function Seo() {
  await requirePermission("seo.manage");
  const [gens, brands, cats, articles, noDesc, articlesNoSeo, reviewSchema] = await Promise.all([
    prisma.shoeGeneration.count({ where: { publishStatus: "PUBLISHED", deletedAt: null } }),
    prisma.brand.count({ where: { deletedAt: null } }),
    prisma.category.count(),
    prisma.article.count({ where: { status: "PUBLISHED", deletedAt: null } }),
    prisma.shoeGeneration.findMany({ where: { publishStatus: "PUBLISHED", deletedAt: null, OR: [{ description: null }, { description: { startsWith: "Seeded catalogue entry" } }, { description: { contains: "not yet confirmed from a published source" } }] }, select: { id: true, fullName: true }, take: 30 }),
    prisma.article.findMany({ where: { status: "PUBLISHED", deletedAt: null, OR: [{ seoTitle: null }, { seoDescription: null }] }, select: { id: true, title: true } }),
    prisma.shoeGeneration.count({ where: { publishStatus: "PUBLISHED", reviewCount: { gt: 0 } } }),
  ]);
  const base = appUrl();
  return (
    <div className="space-y-6">
      <AdminHeader title="SEO & search visibility" subtitle="SSR pages with dynamic titles, descriptions, canonical URLs, Open Graph, Product/Brand/Breadcrumb/Article JSON-LD, XML sitemap and robots.txt. Review schema is emitted only for generations with genuine approved reviews." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5"><Stat label="Indexable shoe pages" value={gens} /><Stat label="Brand pages" value={brands} /><Stat label="Category pages" value={cats} /><Stat label="Published articles" value={articles} /><Stat label="Pages eligible for review schema" value={reviewSchema} /></div>
      <Panel title="Search engines">
        <ul className="divide-y divide-line text-sm">
          <li className="flex flex-wrap items-center justify-between gap-2 px-5 py-3"><span><b>Google Search Console</b> <span className="text-muted">· ownership tag from GOOGLE_SITE_VERIFICATION. Then submit {base}/sitemap.xml in Search Console.</span></span><StatusPill status={process.env.GOOGLE_SITE_VERIFICATION ? "CONNECTED" : "NOT_CONNECTED"} text={process.env.GOOGLE_SITE_VERIFICATION ? "Tag live" : "Not connected"} /></li>
          <li className="flex flex-wrap items-center justify-between gap-2 px-5 py-3"><span><b>Bing Webmaster Tools</b> <span className="text-muted">· ownership tag from BING_SITE_VERIFICATION (Bing also feeds Yahoo, DuckDuckGo and ChatGPT search).</span></span><StatusPill status={process.env.BING_SITE_VERIFICATION ? "CONNECTED" : "NOT_CONNECTED"} text={process.env.BING_SITE_VERIFICATION ? "Tag live" : "Not connected"} /></li>
          <li className="flex flex-wrap items-center justify-between gap-2 px-5 py-3"><span><b>IndexNow</b> <span className="text-muted">· instant re-crawl requests to Bing and others whenever a shoe is published or edited. Needs INDEXNOW_KEY and an https APP_URL.{indexNowKey() ? <> Key file: <a className="link" href="/indexnow-key.txt" target="_blank">/indexnow-key.txt</a></> : null}</span></span>
            <span className="flex items-center gap-2"><StatusPill status={indexNowReady() ? "CONNECTED" : "NOT_CONNECTED"} text={indexNowReady() ? "Active" : "Not connected"} />{indexNowReady() && <ActionButton url="/api/admin/seo/indexnow" method="POST" label="Submit all pages now" className="btn-ghost btn-sm" />}</span></li>
        </ul>
      </Panel>
      <Panel title="Endpoints"><ul className="divide-y divide-line text-sm">{[["XML sitemap", "/sitemap.xml"], ["robots.txt", "/robots.txt"]].map(([l, h]) => <li key={h} className="flex justify-between px-5 py-3"><span>{l}</span><a href={h} className="link" target="_blank">{base}{h}</a></li>)}</ul></Panel>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={`Shoe pages needing unique descriptions (${noDesc.length}${noDesc.length === 30 ? "+" : ""})`}><p className="px-5 pt-3 text-xs text-muted">Each generation should have its own description to avoid duplicate content between generations.</p><Table head={["Generation", ""]}>{noDesc.map((g) => <tr key={g.id}><td className="text-sm">{g.fullName}</td><td><Link href={`/admin/products/${g.id}`} className="btn-ghost btn-sm">Edit</Link></td></tr>)}</Table></Panel>
        <Panel title="Articles missing SEO fields"><Table head={["Article", ""]} empty="All published articles have SEO titles and descriptions.">{articlesNoSeo.map((a) => <tr key={a.id}><td className="text-sm">{a.title}</td><td><Link href={`/admin/content/${a.id}`} className="btn-ghost btn-sm">Edit</Link></td></tr>)}</Table></Panel>
      </div>
    </div>
  );
}
