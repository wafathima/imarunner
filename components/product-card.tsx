import Link from "next/link";
import Image from "next/image";
import type { ShoeCardData } from "@/lib/catalog";
import { formatINR, label } from "@/lib/format";
import { CompareButton } from "./compare-tray";
import { BrandMark } from "./brand-mark";
import { Icon } from "./icons";
import { Tilt, Stagger } from "./motion";
import { Badge, Stars } from "./ui";

const GRID_SIZES = "(min-width:1024px) 30vw, 46vw";

export function ProductCard({ s, priority, sizes = GRID_SIZES, deferRender }: { s: ShoeCardData; priority?: boolean; sizes?: string; deferRender?: boolean }) {
  const discount = s.price && s.mrp && s.mrp > s.price ? Math.round((1 - s.price / s.mrp) * 100) : null;
  return (
    <Tilt className={`group h-full rounded-[22px] ${deferRender ? "cv-auto" : ""}`} max={5}>
      <article data-ripple className="glow-border card relative flex h-full flex-col overflow-hidden transition-shadow duration-500 group-hover:shadow-lift">
        <Link href={`/shoe/${s.slug}`} prefetch={false} className="absolute inset-0 z-10" aria-label={`View ${s.fullName}`} />
        <div className="relative aspect-[5/4] overflow-hidden bg-[radial-gradient(120%_90%_at_30%_10%,rgb(var(--accent-soft)),rgb(var(--surface))_70%)]">
          <div aria-hidden className="absolute -bottom-10 left-1/2 h-24 w-3/4 -translate-x-1/2 rounded-full bg-accent-bright/20 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100" />
          {s.imageUrl ? (
            s.imageUrl.startsWith("/")
              // Local photos: resized, modern-format srcset via next/image (much lighter than the original file on phones)
              ? <Image src={s.imageUrl} alt={s.imageAlt ?? s.fullName} fill sizes={sizes} priority={priority} className={s.imageCredit?.startsWith("Photo:") ? "h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105" : "h-full w-full object-contain p-5 mix-blend-multiply transition duration-700 ease-out group-hover:-rotate-3 group-hover:scale-110 dark:mix-blend-normal"} />
              // eslint-disable-next-line @next/next/no-img-element
              : <img src={s.imageUrl} alt={s.imageAlt ?? s.fullName} className={s.imageCredit?.startsWith("Photo:") ? "relative h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105" : "relative h-full w-full object-contain p-5 mix-blend-multiply transition duration-700 ease-out group-hover:-rotate-3 group-hover:scale-110 dark:mix-blend-normal"} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} referrerPolicy="no-referrer" />
          ) : (
            <BrandMark brand={s.brand} model={s.model} generation={s.generationLabel} accent={s.brandAccent} stackMm={s.heelStackMm} carbon={s.carbon} className="transition duration-700 ease-out group-hover:scale-[1.04]" />
          )}
          {s.imageUrl && s.hoverImageUrl && (
            // Second photo fades in on hover (mouse devices only; never downloaded on phones because it is display:none there)
            // eslint-disable-next-line @next/next/no-img-element
            <img src={s.hoverImageUrl.startsWith("/") ? `/_next/image?url=${encodeURIComponent(s.hoverImageUrl)}&w=640&q=75` : s.hoverImageUrl} alt="" aria-hidden loading="lazy" decoding="async" referrerPolicy="no-referrer"
              className="absolute inset-0 hidden h-full w-full bg-surface object-cover opacity-0 transition-opacity duration-500 [@media(hover:hover)]:block group-hover:opacity-100" />
          )}
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {s.isSponsored && <Badge tone="dark">Sponsored</Badge>}
            {s.releaseStatus === "UPCOMING" || s.releaseStatus === "ANNOUNCED" ? <Badge tone="accent">{label(s.releaseStatus)}</Badge> : null}
            {s.isLowestObserved ? <Badge tone="good"><Icon.TrendDown size={11} /> Lowest we've seen</Badge> : discount && discount >= 5 ? <Badge tone="good">−{discount}%</Badge> : null}
            {s.carbon && <Badge tone="neutral" className="bg-surface/95"><Icon.Layers size={11} /> Carbon</Badge>}
          </div>
          <div className="absolute right-3 top-3 z-20 translate-y-1 opacity-90 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100"><CompareButton item={{ id: s.id, name: s.fullName, slug: s.slug }} /></div>
          {s.imageCredit && <span className="absolute bottom-2 right-2 rounded-full bg-surface/95 px-2 py-0.5 text-[11px] text-muted">{s.imageCredit}</span>}
        </div>
        <div className="flex flex-1 flex-col p-4 pt-3.5">
          <p className="text-[12px] font-medium text-muted">{s.brand}{s.category ? <span className="text-muted/70"> · {s.category}</span> : null}</p>
          <h3 className="mt-0.5 font-display text-[19px] font-bold leading-tight tracking-[-0.03em]">{s.model}{s.generationLabel ? <span className="text-accent"> {s.generationLabel}</span> : null}</h3>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-muted">
            {s.releaseYear && <span className="rounded-full bg-elevated px-2 py-0.5">{s.releaseYear}</span>}
            {s.weightGrams && <span className="rounded-full bg-elevated px-2 py-0.5">{s.weightGrams} g</span>}
            {s.dropMm !== null && <span className="rounded-full bg-elevated px-2 py-0.5">{s.dropMm} mm drop</span>}
          </div>
          <div className="mt-auto flex items-end justify-between gap-2 pt-4">
            {s.price ? (
              <div><p className="text-[11px] text-muted">Lowest verified</p><p className="font-display text-lg font-bold">{formatINR(s.price)}{s.mrp && s.mrp > s.price ? <span className="ml-1.5 text-xs font-medium text-muted line-through">{formatINR(s.mrp)}</span> : null}</p></div>
            ) : (
              <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent">Check prices <Icon.Arrow size={14} className="transition-transform duration-300 group-hover:translate-x-1" /></span>
            )}
            {s.reviewCount > 0 && <Stars value={s.avgRating} count={s.reviewCount} size={12} />}
          </div>
        </div>
      </article>
    </Tilt>
  );
}

export function ProductGrid({ items, cols = 4 }: { items: ShoeCardData[]; cols?: 3 | 4 }) {
  return (
    <Stagger className={`grid grid-cols-2 gap-3 sm:gap-5 ${cols === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
      {items.map((s, i) => <ProductCard key={s.id} s={s} priority={i < 2} deferRender={i >= 6} sizes={cols === 4 ? "(min-width:1024px) 23vw, 46vw" : GRID_SIZES} />)}
    </Stagger>
  );
}

export function ProductRail({ items }: { items: ShoeCardData[] }) {
  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-6 pt-2 no-scrollbar sm:mx-0 sm:px-0">
      {items.map((s) => <div key={s.id} className="w-[72%] shrink-0 snap-start sm:w-[44%] lg:w-[23.5%]"><ProductCard s={s} /></div>)}
    </div>
  );
}
