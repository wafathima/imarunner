import type { Metadata } from "next";
import { appUrl } from "@/lib/env";
import { jsonLd } from "@/lib/seo";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/db";
import { cardInclude, cardsWhere, publicWhere, toCard } from "@/lib/catalog";
import { BEST_DEFAULT_ORDER, BEST_LISTS } from "@/lib/best";
import { formatINR, label, num, timeAgo } from "@/lib/format";
import { ProductRail } from "@/components/product-card";
import { SearchBox } from "@/components/search-box";
import { BrandMark } from "@/components/brand-mark";
import { NewsletterForm } from "@/components/newsletter-form";
import { Runner } from "@/components/runner";
import { Icon, CategoryIcon } from "@/components/icons";
import { CountUp, Meter, Parallax, Reveal, RotatingWords, Spotlight, Stagger, Tilt } from "@/components/motion";
import { QuickFinder } from "@/components/home/quick-finder";
import { BrandMarquee } from "@/components/home/brand-marquee";
import { WhereToBuy } from "@/components/buy-box";
import { Badge } from "@/components/ui";
import { AthleteQuote } from "@/components/athlete-quote";
import { instagramHandle, latestPosts } from "@/lib/instagram";
import { InstagramGlyph, InstagramGrid } from "@/components/instagram-grid";

export const revalidate = 300;
export const metadata: Metadata = {
  title: { absolute: "I’m a Runner · Running shoe specs & prices in India" },
  description: "Find the right running shoe in India. Compare specs with sources, prices from Amazon, Flipkart and Myntra, price history and honest guides for every runner.",
  alternates: { canonical: "/" },
};

const BUDGETS = [
  { label: "₹3,000", max: 3000, note: "First pair" }, { label: "₹5,000", max: 5000, note: "Smart value" }, { label: "₹7,500", max: 7500, note: "Sweet spot" },
  { label: "₹10,000", max: 10000, note: "Serious trainers" }, { label: "₹15,000", max: 15000, note: "Premium foams" }, { label: "₹15,000+", min: 15000, note: "Super shoes" },
];
const PHOTO_CATS: { slug: string; photo: string; line: string }[] = [
  { slug: "road-running", photo: "road", line: "Tarmac, parks & city loops" },
  { slug: "trail-running", photo: "trail", line: "Grip for ghats & hill trails" },
  { slug: "marathon-training", photo: "long-run", line: "Comfort for the long Sunday" },
  { slug: "racing-shoes", photo: "track", line: "Plates, foams & PBs" },
];

function SectionHead({ kicker, title, accent, sub, action }: { kicker: string; title: string; accent?: string; sub?: string; action?: React.ReactNode }) {
  return (
    <Reveal className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <p className="eyebrow mb-3"><span className="h-px w-6 bg-accent-bright" />{kicker}</p>
        <h2 className="text-[34px] font-bold leading-[1.05] sm:text-[44px]">{title} {accent && <span className="serif font-normal italic text-accent">{accent}</span>}</h2>
        {sub && <p className="mt-3 text-[15px] text-muted sm:text-base">{sub}</p>}
      </div>
      {action}
    </Reveal>
  );
}

export default async function Home() {
  const [popular, categories, brands, latest, budgetCounts, drops, lowest, guides, generationCount, listingsCount] = await Promise.all([
    cardsWhere({}, [{ popularityScore: "desc" }, { reviewCount: "desc" }, { releaseYear: { sort: "desc", nulls: "last" } }], 10),
    prisma.category.findMany({ orderBy: { position: "asc" }, include: { _count: { select: { shoes: { where: { generation: publicWhere } } } } } }),
    prisma.brand.findMany({ where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" }, select: { slug: true, name: true } }),
    cardsWhere({ releaseStatus: { in: ["RELEASED", "ANNOUNCED", "UPCOMING"] } }, [{ releaseDate: { sort: "desc", nulls: "last" } }, { releaseYear: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }], 10),
    Promise.all(BUDGETS.map((b) => prisma.shoeGeneration.count({ where: { ...publicWhere, lowestPrice: { not: null, ...(b.max ? { lte: b.max } : {}), ...(b.min ? { gt: b.min } : {}) } } }))),
    prisma.priceHistory.findMany({ where: { genuineDrop: true, recordedAt: { gte: new Date(Date.now() - 14 * 86400_000) }, generation: publicWhere }, include: { generation: true, retailer: true }, orderBy: { dropPct: "desc" }, take: 5 }),
    prisma.shoeGeneration.findMany({ where: { ...publicWhere, lowestPrice: { not: null } }, include: cardInclude, orderBy: { lowestPrice: "asc" }, take: 5 }),
    prisma.article.findMany({ where: { status: "PUBLISHED", deletedAt: null }, orderBy: { publishedAt: "desc" }, take: 3 }),
    prisma.shoeGeneration.count({ where: publicWhere }),
    prisma.retailerListing.count({ where: { status: "ACTIVE", verified: true } }),
  ]);
  const igAll = await latestPosts(8);
  const igPosts = igAll.length >= 4 ? igAll.slice(0, igAll.length - (igAll.length % 4)) : igAll; // full rows only
  const igHandle = instagramHandle();
  const now = new Date();
  const placements = await prisma.placement.findMany({ where: { slot: "homepage_featured", isActive: true, startsAt: { lte: now }, endsAt: { gte: now }, generationId: { not: null } }, take: 8 });
  const featured = placements.length ? (await cardsWhere({ id: { in: placements.map((p) => p.generationId!) } }, undefined, 8)).map((c) => ({ ...c, isSponsored: true })) : [];
  const bests = await Promise.all(BEST_LISTS.slice(0, 8).map(async (b) => ({ ...b, items: await cardsWhere(b.where, b.orderBy ?? BEST_DEFAULT_ORDER, 3) })));
  const withPhoto = { OR: [{ images: { some: {} } }, { listings: { some: { status: "ACTIVE" as const, verified: true, imageUrl: { not: null } } } }] };
  const spotlightRow = await prisma.shoeGeneration.findFirst({ where: { ...publicWhere, ...withPhoto }, include: { ...cardInclude, specification: true }, orderBy: { popularityScore: "desc" } })
    ?? await prisma.shoeGeneration.findFirst({ where: { ...publicWhere, slug: "asics-novablast-5" }, include: { ...cardInclude, specification: true } })
    ?? await prisma.shoeGeneration.findFirst({ where: publicWhere, include: { ...cardInclude, specification: true }, orderBy: { popularityScore: "desc" } });
  const spot = spotlightRow ? toCard(spotlightRow) : null;
  const sp = spotlightRow?.specification;
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  const iconCats = categories.filter((c) => !PHOTO_CATS.some((p) => p.slug === c.slug));
  const GUIDE_PHOTOS = ["lacing", "stairs", "sunset"];

  const site = appUrl();
  const ld = [
    { "@context": "https://schema.org", "@type": "WebSite", name: "I’m a Runner", alternateName: ["I'm a Runner", "Im a Runner", "imarunner"], url: site, inLanguage: "en-IN", potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${site}/running-shoes?q={search_term_string}` }, "query-input": "required name=search_term_string" } },
    { "@context": "https://schema.org", "@type": "Organization", name: "I’m a Runner", alternateName: ["I'm a Runner", "Im a Runner", "imarunner"], url: site, logo: `${site}/brand/logo-512.png`, slogan: "Find your fit. Own your stride.", ...(igHandle ? { sameAs: [`https://www.instagram.com/${igHandle}/`] } : {}) },
  ];
  return (
    <>
      <script {...jsonLd(ld)} />
      {/* ───────────── Hero ───────────── */}
      <section className="relative -mt-[72px] overflow-hidden pt-[72px]">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="animate-aurora absolute -left-56 -top-56 h-[46rem] w-[46rem] rounded-full bg-[radial-gradient(closest-side,rgb(var(--accent-bright)/0.32),rgb(var(--accent-bright)/0.12)_55%,transparent)]" />
          <div className="animate-aurora absolute right-[-16rem] top-0 h-[42rem] w-[42rem] rounded-full bg-[radial-gradient(closest-side,rgb(165_231_255/0.42),rgb(165_231_255/0.15)_55%,transparent)] [animation-delay:-6s]" />
          <div className="absolute inset-0 hidden noise opacity-60 md:block" />
        </div>
        <Spotlight />
        <div className="container-x relative grid grid-cols-1 items-center gap-12 pb-16 pt-10 md:pt-16 lg:grid-cols-[1.08fr_1fr] lg:pb-24">
          <div className="min-w-0">
            <div className="animate-rise"><p className="glass mb-6 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-medium text-ink/80"><span className="relative flex h-2 w-2"><span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-accent-bright" /><span className="relative inline-flex h-2 w-2 rounded-full bg-accent-bright" /></span><span className="hidden sm:inline">India's running-shoe research desk ·</span> <CountUp value={generationCount} /> shoes tracked</p></div>
            <div className="animate-rise" style={{ animationDelay: "0.05s" }}>
              <h1 className="text-[46px] font-extrabold leading-[0.95] tracking-[-0.055em] sm:text-[72px] lg:text-[84px]">
                Find your fit.<br />Own your <span className="serif font-normal italic tracking-[-0.02em] text-gradient">stride.</span>
              </h1>
            </div>
            <div className="animate-rise" style={{ animationDelay: "0.12s" }}>
              <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-muted sm:text-lg"><strong className="font-semibold text-ink">I’m a Runner</strong> is India’s running shoe guide. Discover, compare and choose the right running shoes with detailed specifications, expert insights and real-time price intelligence — for your <RotatingWords className="font-semibold text-ink" words={["first 5K.", "marathon PB.", "monsoon miles.", "trail weekends.", "recovery jogs."]} /></p>
            </div>
            <div className="animate-rise mt-8 max-w-xl" style={{ animationDelay: "0.18s" }}><SearchBox size="lg" placeholder="Try “Pegasus 41”, “trail under 8000”, “nimbus”…" /></div>
            <div className="animate-rise" style={{ animationDelay: "0.24s" }}>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href="/ai-shoe-advisor" className="btn-primary shine"><Icon.Sparkle size={16} /> AI shoe finder</Link>
                <Link href="/compare" className="btn-ghost"><Icon.Compare size={16} /> Compare shoes</Link>
                <Link href="/brands" className="btn-ghost">Explore brands</Link>
              </div>
            </div>
            <div className="animate-rise" style={{ animationDelay: "0.30s" }}>
              <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-line pt-6">
                {[["Generations", generationCount], ["Brands", brands.length], ["Live listings", listingsCount]].map(([l, v]) => (
                  <div key={l as string}><dt className="text-xs text-muted">{l}</dt><dd className="font-display text-3xl font-extrabold tracking-tight"><CountUp value={v as number} /></dd></div>
                ))}
              </dl>
            </div>
          </div>
          <div className="animate-rise relative" style={{ animationDelay: "0.10s" }}>
            <div className="relative aspect-[4/5] overflow-hidden rounded-[36px] shadow-lift sm:aspect-[5/5] lg:aspect-[4/5]">
              <Parallax offset={30} className="absolute inset-[-8%]"><Image src="/images/photos/hero-dawn-run.webp" alt="Runners on an open road at blue dawn" fill priority sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" /></Parallax>
              <div className="absolute inset-0 bg-gradient-to-t from-[#04223a]/70 via-transparent to-[#7dd3fc]/10" />
              <AthleteQuote slug="pt-usha" variant="inline" tone="dark" disclaimer={false} className="absolute bottom-14 left-6 right-6 sm:bottom-16" />
            </div>
            {spot && (
              <Tilt className="group absolute -left-4 -top-6 w-56 rounded-3xl sm:-left-10 sm:w-64" max={10}>
                <Link href={`/shoe/${spot.slug}`} className="glass block rounded-3xl p-4 shadow-lift">
                  <p className="relative z-10 flex items-center gap-1.5 text-[11px] font-semibold text-accent"><Icon.Sparkle size={12} /> Trending now</p>
                  <div className="mt-5 h-24"><div className="animate-float h-full overflow-hidden rounded-2xl">{spot.imageUrl
                    ? (spot.imageUrl.startsWith("/")
                      ? <Image src={spot.imageUrl} alt={spot.fullName} width={256} height={192} sizes="256px" className="blend-img h-full w-full object-contain" />
                      // eslint-disable-next-line @next/next/no-img-element
                      : <img src={spot.imageUrl} alt={spot.fullName} loading="lazy" className="blend-img h-full w-full object-contain" />)
                    : <BrandMark brand={spot.brand} model={spot.model} generation={spot.generationLabel} size="sm" />}</div></div>
                  <p className="mt-3 font-display text-lg font-bold leading-tight">{spot.fullName}</p>
                  <p className="text-xs text-muted">{spot.category} · tap to research</p>
                </Link>
              </Tilt>
            )}
            <div className="glass absolute -bottom-10 right-4 flex items-center gap-3 rounded-2xl px-4 py-3 shadow-lift sm:right-8">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent-soft text-accent"><Icon.Shield size={20} /></span>
              <div><p className="text-sm font-semibold">Zero fake prices</p><p className="text-xs text-muted">Only verified retailer data</p></div>
            </div>
          </div>
        </div>
        <div className="container-x relative pb-10"><BrandMarquee brands={brands} /></div>
      </section>

      <div className="container-x space-y-28 py-16">
        {/* ───────────── Quick finder ───────────── */}
        <section>
          <SectionHead kicker="Three taps" title="Tell us how you run." accent="We'll narrow it down." sub="Live results from our catalogue — every tap re-ranks instantly." />
          <Reveal><QuickFinder /></Reveal>
        </section>

        {/* ───────────── Popular ───────────── */}
        <section>
          <SectionHead kicker="Trending" title="What runners are" accent="researching now" sub="Ranked by real activity on I’m a Runner — views, comparisons and saves. Never by who paid." action={<Link href="/running-shoes" className="btn-ghost btn-sm">View all <Icon.Arrow size={14} /></Link>} />
          <ProductRail items={popular} />
        </section>

        {/* ───────────── Sponsored (separate from organic lists) ───────────── */}
        {featured.length > 0 && (
          <section>
            <SectionHead kicker="Partners" title="Featured" accent="by our partners" sub="Paid placements, clearly labelled. They never affect our rankings, comparisons or AI picks." />
            <ProductRail items={featured} />
          </section>
        )}

        {/* ───────────── Run types ───────────── */}
        <section>
          <SectionHead kicker="Run types" title="Built for the run" accent="you actually do." />
          <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PHOTO_CATS.map((p) => {
              const c = catBySlug.get(p.slug);
              return (
                <Link key={p.slug} href={`/category/${p.slug}`} className="group relative block aspect-[3/4] overflow-hidden rounded-[28px] shadow-card">
                  <Image src={`/images/photos/${p.photo}.webp`} alt="" fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover transition duration-[1.2s] ease-out group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#03182b]/85 via-[#03182b]/10 to-transparent transition duration-500 group-hover:from-[#0369a1]/85" />
                  <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                    <span className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-white/15 backdrop-blur transition duration-500 group-hover:rotate-[-8deg] group-hover:bg-white group-hover:text-accent"><CategoryIcon slug={p.slug} /></span>
                    <p className="font-display text-2xl font-bold">{c?.name}</p>
                    <p className="text-sm text-white/75">{p.line}</p>
                    <p className="mt-3 inline-flex items-center gap-1 text-sm font-semibold">{c?._count.shoes} shoes <Icon.Arrow size={15} className="transition-transform duration-300 group-hover:translate-x-1" /></p>
                  </div>
                </Link>
              );
            })}
          </Stagger>
          <Stagger className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" gap={0.04}>
            {iconCats.map((c) => (
              <Link key={c.id} href={`/category/${c.slug}`} className="glow-border group card flex items-center gap-3 p-4 transition duration-300 hover:-translate-y-1 hover:shadow-lift">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent transition duration-500 group-hover:rotate-[-8deg] group-hover:bg-accent group-hover:text-white"><CategoryIcon slug={c.slug} /></span>
                <span className="min-w-0"><span className="block truncate font-semibold">{c.name}</span><span className="text-xs text-muted">{c._count.shoes} shoes</span></span>
              </Link>
            ))}
          </Stagger>
        </section>

        {/* ───────────── Spotlight ───────────── */}
        {spot && (
          <section className="relative overflow-hidden rounded-[36px] border border-line bg-surface p-6 shadow-card sm:p-12">
            <div aria-hidden className="animate-aurora absolute -right-32 -top-32 h-96 w-96 rounded-full bg-accent-bright/25 blur-3xl" />
            <div className="relative grid items-center gap-10 lg:grid-cols-2">
              <Reveal>
                <p className="eyebrow mb-3"><span className="h-px w-6 bg-accent-bright" />Shoe of the week</p>
                <h2 className="text-[40px] font-extrabold leading-none sm:text-[56px]">{spot.model} <span className="serif font-normal italic text-accent">{spot.generationLabel}</span></h2>
                <p className="mt-4 max-w-md text-muted">{spot.brand}'s {spot.category?.toLowerCase() ?? "trainer"}{sp?.midsoleTechnology ? ` built on ${sp.midsoleTechnology}` : ""}. {sp?.usages.length ? `Positioned for ${sp.usages.map((u) => label(u).toLowerCase()).slice(0, 3).join(", ")}.` : ""}</p>
                <div className="mt-8 grid max-w-md gap-4">
                  <Meter label="Heel-to-toe drop" value={num(sp?.dropMm)} max={12} display={sp?.dropMm != null ? `${num(sp.dropMm)} mm` : "Pending"} />
                  <Meter label="Cushioning" value={sp?.cushioning ? ["MINIMAL", "MODERATE", "BALANCED", "HIGH", "MAX"].indexOf(sp.cushioning) + 1 : null} max={5} display={label(sp?.cushioning)} />
                  <Meter label="Versatility (intended uses)" value={sp?.usages.length ?? null} max={5} display={sp?.usages.length ? `${sp.usages.length} of 5` : "Pending"} />
                </div>
                <div className="mt-8 max-w-md"><WhereToBuy slug={spot.slug} name={spot.fullName} compact /></div>
                <Link href={`/shoe/${spot.slug}`} className="link mt-5 inline-flex items-center gap-1 text-sm font-semibold">Full specs, sources & reviews <Icon.Arrow size={14} /></Link>
              </Reveal>
              <Reveal delay={0.1}>
                <Tilt className="group rounded-[32px]" max={8}>
                  <div className="relative aspect-square rounded-[32px] bg-[radial-gradient(70%_60%_at_50%_45%,rgb(var(--accent-soft)),transparent_70%)]">
                    <svg aria-hidden viewBox="0 0 400 400" className="absolute inset-0 h-full w-full text-accent-bright/50"><circle cx="200" cy="200" r="150" fill="none" stroke="currentColor" strokeDasharray="4 10" className="origin-center animate-[spin-slow_40s_linear_infinite]" /><circle cx="200" cy="200" r="110" fill="none" stroke="currentColor" strokeOpacity=".4" /></svg>
                    <div className="animate-float absolute inset-[12%]">
                      {spot.imageUrl
                        ? (spot.imageUrl.startsWith("/")
                          ? <Image src={spot.imageUrl} alt={spot.fullName} fill sizes="(min-width:1024px) 34vw, 76vw" className="object-contain blend-img" />
                          // eslint-disable-next-line @next/next/no-img-element
                          : <img src={spot.imageUrl} alt={spot.fullName} loading="lazy" className="h-full w-full object-contain blend-img" />)
                        : <BrandMark brand={spot.brand} model={spot.model} generation={spot.generationLabel} size="lg" />}
                    </div>
                  </div>
                </Tilt>
              </Reveal>
            </div>
          </section>
        )}

        {/* ───────────── Budget ───────────── */}
        <section>
          <SectionHead kicker="Budget" title="Great shoes at" accent="every price." sub="Counts include only shoes with a verified, current retailer price." />
          <Stagger className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" gap={0.05}>
            {BUDGETS.map((b, i) => (
              <Link key={b.label} href={b.max ? `/running-shoes?priceMax=${b.max}&sort=price_asc` : `/running-shoes?priceMin=${b.min}&sort=price_desc`} className="glow-border group card relative block overflow-hidden p-5 transition duration-300 hover:-translate-y-1 hover:shadow-lift">
                <p className="text-xs text-muted">{b.max ? "Under" : "Above"}</p>
                <p className="font-display text-[28px] font-extrabold tracking-tight">{b.label}</p>
                <p className="mt-1 text-xs font-medium text-accent">{b.note}</p>
                <p className="mt-4 text-[11px] text-muted">{budgetCounts[i] ? `${budgetCounts[i]} verified prices` : "Prices sync once retailers connect"}</p>
                <Icon.Arrow size={16} className="absolute right-4 top-5 text-muted transition duration-300 group-hover:translate-x-1 group-hover:text-accent" />
              </Link>
            ))}
          </Stagger>
        </section>

        {/* ───────────── Latest ───────────── */}
        <section>
          <SectionHead kicker="Fresh drops" title="Latest" accent="releases" sub="Every generation stored separately — the new one never overwrites the old." action={<Link href="/latest-releases" className="btn-ghost btn-sm">See all <Icon.Arrow size={14} /></Link>} />
          <ProductRail items={latest} />
        </section>

        {/* ───────────── Best lists ───────────── */}
        <section>
          <SectionHead kicker="Editors' lists" title="The best running shoes," accent="by need." sub="Transparent criteria. Zero paid placements." action={<Link href="/best-running-shoes" className="btn-ghost btn-sm">All lists <Icon.Arrow size={14} /></Link>} />
          <Stagger className="grid gap-4 md:grid-cols-2 lg:grid-cols-4" gap={0.05}>
            {bests.map((b, bi) => (
              <Link key={b.slug} href={`/best-running-shoes#${b.slug}`} className="glow-border group card flex h-full flex-col p-5 transition duration-300 hover:-translate-y-1 hover:shadow-lift">
                <span className="font-display text-sm font-bold text-accent-bright">{String(bi + 1).padStart(2, "0")}</span>
                <h3 className="mt-1 font-display text-lg font-bold leading-snug transition group-hover:text-accent">{b.title.replace("Best running shoes for ", "For ").replace("Best ", "")}</h3>
                <ol className="mt-3 flex-1 space-y-1.5 text-sm">
                  {b.items.length ? b.items.map((s, i) => <li key={s.id} className="flex gap-2"><span className="w-4 text-muted">{i + 1}</span><span className="truncate">{s.fullName}</span></li>) : <li className="text-muted">Waiting on verified data</li>}
                </ol>
              </Link>
            ))}
          </Stagger>
        </section>

        {/* ───────────── Price intelligence ───────────── */}
        <section>
          <SectionHead kicker="Price intelligence" title="Real price drops." accent="Not fake discounts." sub="A drop counts only if it beats the 30-day median we actually recorded — inflated MRPs don't fool us." action={<Link href="/deals" className="btn-ghost btn-sm">All deals <Icon.Arrow size={14} /></Link>} />
          {drops.length || lowest.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <Reveal className="card p-6">
                <h3 className="mb-3 flex items-center gap-2 font-semibold"><Icon.TrendDown className="text-good" /> Genuine price drops</h3>
                {drops.length ? <ul className="divide-y divide-line">{drops.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-3 py-3 text-sm"><Link href={`/price-history/${d.generation!.slug}`} className="min-w-0 hover:text-accent"><span className="block truncate font-medium">{d.generation!.fullName}</span><span className="text-xs text-muted">{d.retailer.name} · {timeAgo(d.recordedAt)}</span></Link><span className="text-right"><span className="block font-semibold">{formatINR(Number(d.price))}</span><Badge tone="good">−{Number(d.dropPct)}%</Badge></span></li>
                ))}</ul> : <p className="text-sm text-muted">No genuine drops in the last 14 days.</p>}
              </Reveal>
              <Reveal delay={0.08} className="card p-6">
                <h3 className="mb-3 flex items-center gap-2 font-semibold"><Icon.Tag className="text-accent" /> Lowest verified prices</h3>
                <ul className="divide-y divide-line">{lowest.map(toCard).map((s) => <li key={s.id} className="flex items-center justify-between py-3 text-sm"><Link href={`/shoe/${s.slug}`} className="truncate font-medium hover:text-accent">{s.fullName}</Link><span className="font-semibold">{formatINR(s.price)}</span></li>)}</ul>
              </Reveal>
            </div>
          ) : (
            <Reveal className="card relative grid items-center gap-8 overflow-hidden p-8 md:grid-cols-[1fr_1.1fr]">
              <div>
                <h3 className="font-display text-2xl font-bold">Live prices are switching on.</h3>
                <p className="mt-2 text-muted">Price history appears here as soon as Amazon, Flipkart and partner feeds are connected. Until then, every shoe page links straight to the retailers' live listings — we just won't invent a number.</p>
                <Link href="/price-comparison" className="btn-ghost btn-sm mt-5">How price tracking works <Icon.Arrow size={14} /></Link>
              </div>
              <svg viewBox="0 0 420 180" className="w-full" aria-hidden>
                <defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38bdf8" stopOpacity=".35" /><stop offset="1" stopColor="#38bdf8" stopOpacity="0" /></linearGradient></defs>
                {[40, 80, 120, 160].map((y) => <line key={y} x1="0" x2="420" y1={y} y2={y} stroke="rgb(var(--line))" />)}
                <path d="M0 70 L60 70 L60 62 L130 62 L130 96 L210 96 L210 84 L280 84 L280 128 L350 128 L350 120 L420 120 L420 180 L0 180Z" fill="url(#pg)" />
                <path className="draw-path" d="M0 70 L60 70 L60 62 L130 62 L130 96 L210 96 L210 84 L280 84 L280 128 L350 128 L350 120 L420 120" fill="none" stroke="#0284c7" strokeWidth="2.5" />
                <circle cx="280" cy="128" r="6" fill="#38bdf8" className="animate-pulse-ring" />
              </svg>
            </Reveal>
          )}
        </section>

        {/* ───────────── Trust ───────────── */}
        <section className="grid gap-4 md:grid-cols-3">
          {[
            { i: <Icon.Layers size={22} />, t: "Every spec has a source", d: "Manufacturer, lab, editorial or retailer — labelled on every value, so you know what to trust." },
            { i: <Icon.Rupee size={22} />, t: "Prices we didn't make up", d: "Only verified retailer data, timestamped. Lowest observed means lowest we actually saw." },
            { i: <Icon.Balance size={22} />, t: "Rankings money can't buy", d: "Sponsorships are labelled and never touch our lists, comparisons or AI picks." },
          ].map((x, i) => (
            <Reveal key={x.t} delay={i * 0.08} className="card p-6">
              <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-accent-bright to-accent text-white shadow-glow">{x.i}</span>
              <h3 className="font-display text-xl font-bold">{x.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{x.d}</p>
            </Reveal>
          ))}
        </section>

        {/* ───────────── AI advisor ───────────── */}
        <Reveal as="section" className="relative overflow-hidden rounded-[36px] bg-[#061526] p-8 text-white sm:p-14">
          <div aria-hidden className="animate-aurora absolute -right-24 -top-24 h-96 w-96 rounded-full bg-accent-bright/40 blur-3xl" />
          <div aria-hidden className="absolute inset-0 noise opacity-40" />
          <div className="relative grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[13px] font-medium text-sky-200"><Icon.Sparkle size={14} /> Meet Pace, your AI shoe advisor</p>
              <h2 className="text-[38px] font-extrabold leading-[1.02] sm:text-[52px]">Twelve questions. <span className="serif font-normal italic text-sky-300">Five honest picks.</span></h2>
              <p className="mt-5 max-w-lg text-white/70">Tell Pace how, where and how much you run. Every shoe in our database gets scored on fit to you — and each pick comes with its trade-offs. No invented models, no paid rankings, no medical claims.</p>
              <Link href="/ai-shoe-advisor" className="btn shine mt-8 bg-white px-6 py-3 text-[#061526] hover:-translate-y-0.5 hover:shadow-[0_14px_40px_-12px_rgb(125_211_252/0.8)]">Start the advisor <Icon.Arrow size={16} /></Link>
            </div>
            <div className="relative grid place-items-center">
              <div className="absolute h-56 w-56 rounded-full border border-dashed border-sky-300/30 animate-[spin-slow_30s_linear_infinite]" />
              <div className="text-white"><Runner size={170} /></div>
              <div className="glass absolute -right-2 top-4 rounded-2xl px-3 py-2 text-xs text-ink shadow-lift">Match score <b className="text-accent">92</b></div>
              <div className="glass absolute -left-2 bottom-10 rounded-2xl px-3 py-2 text-xs text-ink shadow-lift">“Built for long runs”</div>
            </div>
          </div>
        </Reveal>

        {/* ───────────── A running great ───────────── */}
        <AthleteQuote slug="milkha-singh" variant="band" />

        {/* ───────────── Guides ───────────── */}
        <section>
          <SectionHead kicker="Learn" title="Guides written by runners," accent="for runners." action={<Link href="/guides" className="btn-ghost btn-sm">All guides <Icon.Arrow size={14} /></Link>} />
          <Stagger className="grid gap-5 md:grid-cols-3">
            {guides.map((g, i) => (
              <Link key={g.id} href={`/guides/${g.slug}`} className="group card block overflow-hidden transition duration-500 hover:-translate-y-1 hover:shadow-lift">
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image src={g.coverImageUrl ?? `/images/photos/${GUIDE_PHOTOS[i % 3]}.webp`} alt="" fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover transition duration-[1.2s] group-hover:scale-110" />
                  <span className="absolute left-4 top-4"><Badge tone="neutral" className="bg-white/85 backdrop-blur">{g.type.replace("_", " ").toLowerCase()}</Badge></span>
                </div>
                <div className="p-6">
                  <h3 className="font-display text-xl font-bold leading-snug transition group-hover:text-accent">{g.title}</h3>
                  <p className="mt-2 line-clamp-2 text-sm text-muted">{g.excerpt}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-accent">Read <Icon.Arrow size={14} className="transition-transform group-hover:translate-x-1" /></span>
                </div>
              </Link>
            ))}
          </Stagger>
        </section>

        {/* ───────────── Instagram (mirrored from the brand account) ───────────── */}
        {igPosts.length > 0 && (
          <section>
            <SectionHead kicker="On Instagram" title="Fresh from" accent="the feed." sub="Posted on Instagram, collected here. Tap a shoe tag for specs and prices."
              action={igHandle ? <a href={`https://www.instagram.com/${igHandle}/`} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm"><InstagramGlyph size={15} /> @{igHandle}</a> : <Link href="/instagram" className="btn-ghost btn-sm">See all <Icon.Arrow size={14} /></Link>} />
            <Reveal><InstagramGrid posts={igPosts} /></Reveal>
          </section>
        )}

        {/* ───────────── Newsletter ───────────── */}
        <Reveal as="section" className="relative overflow-hidden rounded-[36px] text-white">
          <Image src="/images/photos/wet-road.webp" alt="" fill sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#031627]/95 via-[#031627]/80 to-[#0369a1]/60" />
          <div className="relative grid gap-8 p-8 sm:p-14 lg:grid-cols-2">
            <div>
              <h2 className="text-[36px] font-extrabold leading-tight sm:text-[48px]">Stay a stride <span className="serif font-normal italic text-sky-300">ahead.</span></h2>
              <p className="mt-3 max-w-md text-white/75">New releases, genuine price drops and buying guides — only the topics you pick. One email a week, max.</p>
            </div>
            <NewsletterForm />
          </div>
        </Reveal>
        <p className="text-center text-[11px] text-muted">Lifestyle photography: Unsplash (Unsplash License). Product photos are official retailer images.</p>
      </div>
    </>
  );
}
