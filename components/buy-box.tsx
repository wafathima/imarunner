import { RETAILER_LINKS } from "@/lib/affiliate";
import { Icon } from "./icons";

/** Retailer deep links (affiliate-tagged server-side via /go/r/…). No prices shown — those come only from verified data. */
export function WhereToBuy({ slug, name, compact, brand }: { slug: string; name: string; compact?: boolean; brand?: { slug: string; name: string } }) {
  return (
    <div>
      {!compact && <p className="mb-2.5 text-[13px] font-semibold">Check today's price at</p>}
      <div className={`grid gap-2 ${compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"}`}>
        {brand && !compact && (
          <a href={`/go/b/${brand.slug}?g=${slug}`} target="_blank" rel="sponsored nofollow noopener" aria-label={`${brand.name} official store: ${name} (opens in new tab)`}
            className="glow-border group relative col-span-2 flex items-center justify-between gap-2 overflow-hidden rounded-2xl border border-accent-bright/50 bg-accent-soft px-3.5 py-3 text-sm font-semibold text-accent transition duration-300 hover:-translate-y-0.5 hover:shadow-glow sm:col-span-1">
            <span className="flex items-center gap-2"><Icon.Shield size={15} />{brand.name} official</span>
            <Icon.ArrowUpRight size={16} className="transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        )}
        {RETAILER_LINKS.slice(0, compact ? 2 : 5).map((r) => (
          <a key={r.slug} href={`/go/r/${r.slug}?g=${slug}`} target="_blank" rel="sponsored nofollow noopener" aria-label={`Check price of ${name} on ${r.name} (opens in new tab)`}
            className="glow-border group relative flex items-center justify-between gap-2 overflow-hidden rounded-2xl border border-line bg-surface px-3.5 py-3 text-sm font-semibold transition duration-300 hover:-translate-y-0.5 hover:shadow-glow">
            <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color }} />{r.short}</span>
            <Icon.ArrowUpRight size={16} className="text-muted transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
          </a>
        ))}
      </div>
      {!compact && <p className="mt-2.5 text-[11px] leading-relaxed text-muted">Opens the retailer's live listing for this exact model. Prices, sizes and offers are set by the retailer. We may earn a commission — it never affects our rankings.</p>}
    </div>
  );
}
