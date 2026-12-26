export function BrandMarquee({ brands }: { brands: { slug: string; name: string }[] }) {
  const row = [...brands, ...brands];
  return (
    <div className="marquee-pause relative overflow-hidden py-2 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
      <div className="animate-marquee flex w-max items-center gap-12">
        {row.map((b, i) => (
          <a key={`${b.slug}-${i}`} href={`/brands/${b.slug}`} className="whitespace-nowrap font-display text-2xl font-bold tracking-[-0.04em] text-ink/55 transition-colors duration-300 hover:text-accent sm:text-3xl" aria-hidden={i >= brands.length} tabIndex={i >= brands.length ? -1 : undefined}>{b.name}</a>
        ))}
      </div>
    </div>
  );
}
