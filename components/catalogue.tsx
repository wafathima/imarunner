import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { facetCounts, listShoes, SORT_OPTIONS, type ShoeFilters } from "@/lib/catalog";
import { label } from "@/lib/format";
import { ProductGrid } from "./product-card";
import { ActiveFilterChips, FilterPanel, MobileFilters, SortSelect, type FilterConfig } from "./filters";
import { EmptyState, Pagination } from "./ui";
import { LoadMoreShoes } from "./load-more";

/** First screen shows 12 shoes (fast on phones); "Show more" adds 12 at a time. */
const PER_PAGE = 12;

/** Shared catalogue view: faceted filters + sort + pagination (all URL-driven, SSR). */
export async function Catalogue({ filters, basePath, advanced, lockedParams = {} }: { filters: ShoeFilters; basePath: string; advanced?: boolean; lockedParams?: Record<string, string> }) {
  const [result, facets, brands, cats, retailers] = await Promise.all([
    listShoes({ ...filters, perPage: filters.perPage ?? PER_PAGE }),
    facetCounts(filters),
    prisma.brand.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } }),
    prisma.category.findMany({ orderBy: { position: "asc" } }),
    prisma.retailer.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);
  const config: FilterConfig = {
    brands: brands.map((b) => ({ value: b.slug, label: b.name, count: facets.brand[b.slug] ?? 0 })),
    categories: cats.map((c) => ({ value: c.slug, label: c.name, count: facets.category[c.slug] ?? 0 })),
    cushioning: ["MINIMAL", "MODERATE", "BALANCED", "HIGH", "MAX"].map((v) => ({ value: v, label: label(v), count: facets.cushioning[v] ?? 0 })),
    stability: ["NEUTRAL", "STABLE_NEUTRAL", "STABILITY", "MOTION_CONTROL"].map((v) => ({ value: v, label: label(v), count: facets.stability[v] ?? 0 })),
    retailers: retailers.map((r) => ({ value: r.slug, label: r.name })),
    advanced,
  };
  const labels = {
    brand: Object.fromEntries(brands.map((b) => [b.slug, b.name])), category: Object.fromEntries(cats.map((c) => [c.slug, c.name])),
    retailer: Object.fromEntries(retailers.map((r) => [r.slug, r.name])), cushioning: Object.fromEntries(config.cushioning.map((c) => [c.value, c.label])),
    stability: Object.fromEntries(config.stability.map((c) => [c.value, c.label])), surface: {}, width: {},
  };
  const qs = (p: number) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) if (v !== undefined && k !== "page" && k !== "perPage" && !(k in lockedParams)) u.set(k, Array.isArray(v) ? v.join(",") : String(v === true ? "1" : v));
    u.set("page", String(p));
    return `${basePath}?${u.toString()}`;
  };
  const apiQuery = (() => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filters, ...lockedParams })) if (v !== undefined && k !== "page" && k !== "perPage") u.set(k, Array.isArray(v) ? v.join(",") : String(v === true ? "1" : v));
    return u.toString();
  })();
  const sortOptions = SORT_OPTIONS.filter(([v]) => v !== "relevance" || filters.q);
  return (
    <Suspense>
      <h2 className="sr-only">Shoes and filters</h2>
      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block"><div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2"><FilterPanel config={config} /></div></aside>
        <div>
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm text-muted"><b className="text-ink">{result.total}</b> shoes{filters.q ? <> for “{filters.q}”</> : null}</p>
            <div className="flex items-center gap-2"><MobileFilters config={config} total={result.total} /><SortSelect options={sortOptions} value={result.sort} /></div>
          </div>
          <ActiveFilterChips labels={labels} />
          {result.appliedIntent && (result.appliedIntent.priceMax || result.appliedIntent.categories.length) ? (
            <p className="mb-4 rounded-xl bg-accent-soft px-3 py-2 text-xs text-accent">Understood your search as: {[result.appliedIntent.text && `“${result.appliedIntent.text}”`, result.appliedIntent.priceMax && `under ₹${result.appliedIntent.priceMax.toLocaleString("en-IN")}`, ...result.appliedIntent.categories.map((c) => labels.category[c])].filter(Boolean).join(" · ")}</p>
          ) : null}
          {result.items.length ? <ProductGrid items={result.items} cols={3} /> : (
            <EmptyState title="No shoes match these filters" body={filters.priceMax || filters.priceMin ? "Price filters only include shoes with a verified current retailer price. Try removing the price filter." : "Try removing a filter or searching for a different model."} action={<Link href={basePath} className="btn-dark">Reset filters</Link>} />
          )}
          {result.items.length > 0 && <LoadMoreShoes key={apiQuery + result.page} query={apiQuery} page={result.page} pages={result.pages} perPage={result.perPage} total={result.total} />}
          <Pagination page={result.page} pages={result.pages} hrefFor={qs} />
        </div>
      </div>
    </Suspense>
  );
}
