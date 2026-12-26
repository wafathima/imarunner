import { ShoeGallery, type GallerySlide } from "@/components/shoe-gallery";
import { angleOf } from "@/lib/shoe-photo-slots";
import { shoeFaq, shoeMetaDescription, shoeSummary } from "@/lib/shoe-summary";

/** Old seeded descriptions were one shared template; those pages get a unique data-driven summary instead. */
const isTemplated = (d: string | null) => !d || /specifications with their sources|Seeded catalogue entry|not yet confirmed from a published source/.test(d);
import { clampDesc, fitTitle } from "@/lib/seo";
import { draftMode } from "next/headers";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { cardsWhere, getGenerationBySlug, toCompareShoe } from "@/lib/catalog";
import { formatDate, formatINR, label, num, timeAgo } from "@/lib/format";
import { suitability } from "@/lib/compare";
import { Breadcrumbs, Badge, ProvenanceBadge, Stars, SectionHeader, EmptyState } from "@/components/ui";
import { BrandMark } from "@/components/brand-mark";
import { SpecTable } from "@/components/spec-table";
import { ShoeActions, TrackView } from "@/components/shoe-actions";
import { CommunityMedia, ReviewForm, ReviewList, type ReviewView } from "@/components/reviews";
import { AUTHOR_SELECT, publicAuthor } from "@/lib/runner-profile";
import { byMostHelpful } from "@/lib/review-rank";
import { mediaView } from "@/lib/community";
import { ProductRail } from "@/components/product-card";
import { WhereToBuy } from "@/components/buy-box";
import { hasBrandStore } from "@/lib/affiliate";
import { MobileBuyBar } from "@/components/mobile-buy-bar";
import { FitCard } from "@/components/fit-card";
import { LiteYouTube } from "@/components/lite-youtube";
import { SearchButtons } from "@/components/search-buttons";
import { GEAR } from "@/lib/growth";
import { Icon } from "@/components/icons";
import { Meter, Reveal } from "@/components/motion";
import { latestPosts } from "@/lib/instagram";
import { InstagramGrid } from "@/components/instagram-grid";

/** Served from cache and rebuilt in the background at most every 5 minutes. */
export const revalidate = 300;

type P = { params: Promise<{ slug: string }> };

/** Pages are built on first visit, then served from cache. */
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const g = await getGenerationBySlug((await params).slug);
  if (!g || g.publishStatus !== "PUBLISHED") return { title: "Shoe not found" };
  const s = g.specification;
  const facts = [s?.weightGrams && `${s.weightGrams} g`, s?.dropMm !== null && s?.dropMm !== undefined && `${num(s.dropMm)} mm drop`, s?.cushioning && `${label(s.cushioning).toLowerCase()} cushioning`].filter(Boolean).join(", ");
  void facts;
  const desc = clampDesc(shoeMetaDescription(g as never));
  const n = g.fullName;
  const cats = g.categories.map((c) => c.category.name.toLowerCase());
  const keywords = [n, `${n} review`, `${n} price in India`, `${n} weight`, `${n} drop`, `${g.model.brand.name} ${g.model.name}`, `${g.model.brand.name} running shoes`, ...cats.slice(0, 3).map((c) => `best ${c} India`), "running shoes India"];
  return { title: fitTitle(`${n} reviews, specs & price in India`, `${n}: reviews, specs & price`, `${n} reviews & specs`, n), description: desc, keywords, alternates: { canonical: `/shoe/${g.slug}` }, openGraph: { title: `${n} — specs & price in India`, description: desc, type: "website", url: `/shoe/${g.slug}`, siteName: "I’m a Runner", locale: "en_IN" } };
}

const SUIT = { designed: { t: "Designed for", tone: "good" as const }, suitable: { t: "Suitable", tone: "accent" as const }, not_designed: { t: "Not designed for", tone: "neutral" as const }, unknown: { t: "Not enough data", tone: "neutral" as const } };

export default async function ShoePage({ params }: P) {
  const g = await getGenerationBySlug((await params).slug);
  if (!g || (g.publishStatus !== "PUBLISHED" && !(await draftMode()).isEnabled)) notFound();
  const brand = g.model.brand;
  const [reviews, related, history] = await Promise.all([
    prisma.review.findMany({ where: { generationId: g.id, status: "APPROVED", deletedAt: null }, include: { user: { select: AUTHOR_SELECT }, ratings: true, media: { orderBy: { position: "asc" } } }, orderBy: { helpfulCount: "desc" }, take: 100 }),
    cardsWhere({ id: { not: g.id }, categories: { some: { categoryId: { in: g.categories.map((c) => c.categoryId) } } } }, undefined, 8),
    prisma.priceHistory.aggregate({ where: { generationId: g.id }, _min: { price: true }, _count: true }),
  ]);
  const compareShoe = toCompareShoe({ ...g, images: g.images.slice(0, 1) } as never);
  const listings = g.listings;
  const best = listings.find((l) => l.id === g.lowestPriceListingId) ?? null;
  const price = num(g.lowestPrice);
  const mrp = num(g.lowestPriceMrp);
  const sizes = [...new Set(listings.flatMap((l) => l.sizesAvailable))];
  const reviewViews: ReviewView[] = reviews.map((r) => ({
    id: r.id, overall: r.overall, title: r.title, body: r.body, ...publicAuthor(r.user), createdAt: r.createdAt.toISOString(),
    verifiedPurchase: r.verifiedPurchase, helpfulCount: r.helpfulCount, runningExperience: r.runningExperience, weeklyKm: r.weeklyKm, dateOfUse: r.dateOfUse?.toISOString() ?? null, kmUsed: r.kmUsed,
    ratings: Object.fromEntries(r.ratings.map((x) => [x.aspect, x.score])),
    sizing: r.sizing, commentCount: r.commentCount, media: r.media.map(mediaView),
  })).sort(byMostHelpful());
  const communityMedia = reviewViews.flatMap((r) => (r.media ?? []).map((m) => ({ ...m, reviewId: r.id, author: r.author }))).slice(0, 24);
  const intro = isTemplated(g.description) ? shoeSummary(g as never) : g.description!;
  const faq = shoeFaq(g as never);
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: g.fullName, brand: { "@type": "Brand", name: brand.name }, model: g.name,
    description: intro, url: `${appUrl()}/shoe/${g.slug}`, image: g.images.map((i) => (i.url.startsWith("http") ? i.url : `${appUrl()}${i.url}`)),
    category: "Running shoes",
    ...(g.releaseYear ? { releaseDate: String(g.releaseYear) } : {}),
    ...(g.specification?.weightGrams ? { weight: { "@type": "QuantitativeValue", value: g.specification.weightGrams, unitCode: "GRM" } } : {}),
    additionalProperty: ([["Heel stack height", g.specification?.heelStackMm], ["Forefoot stack height", g.specification?.forefootStackMm], ["Heel-to-toe drop", g.specification?.dropMm]] as const)
      .filter(([, v]) => v != null).map(([name, v]) => ({ "@type": "PropertyValue", name, value: num(v), unitCode: "MMT" })),
    ...(listings.length && price ? { offers: { "@type": "AggregateOffer", priceCurrency: "INR", lowPrice: price, highPrice: Math.max(...listings.filter((l) => l.price).map((l) => Number(l.price))), offerCount: listings.filter((l) => l.price).length } } : {}),
    ...(reviewViews.length ? { review: reviewViews.slice(0, 5).map((r) => ({ "@type": "Review", name: r.title, reviewBody: r.body.slice(0, 600), datePublished: r.createdAt.slice(0, 10), author: { "@type": "Person", name: r.author }, reviewRating: { "@type": "Rating", ratingValue: r.overall, bestRating: 5, worstRating: 1 } })) } : {}),
    ...(g.reviewCount > 0 && g.avgRating ? { aggregateRating: { "@type": "AggregateRating", ratingValue: Number(g.avgRating), reviewCount: g.reviewCount, bestRating: 5, worstRating: 1 } } : {}),
  };
  const sizingRows = await prisma.review.groupBy({ by: ["sizing"], where: { generationId: g.id, status: "APPROVED", sizing: { not: null } }, _count: true });
  const votes = { small: 0, true: 0, large: 0 };
  for (const r of sizingRows) if (r.sizing && r.sizing in votes) votes[r.sizing as keyof typeof votes] = r._count;
  const igPosts = await latestPosts(3, g.id);
  const commons = (licence: string | null) => licence?.match(/https:\/\/commons\.wikimedia\.org\/\S+/)?.[0] ?? null;
  const slides: GallerySlide[] = g.images.length
    ? g.images.map((i, n) => ({ url: i.url, alt: i.alt, credit: i.credit, source: commons(i.licence), label: angleOf(i.alt) ?? `Photo ${n + 1}`, cover: !!commons(i.licence) || !!i.credit?.startsWith("Photo:") }))
    : (() => { const l = listings.find((x) => x.imageUrl); return l ? [{ url: l.imageUrl!, alt: g.fullName, credit: `Image: ${l.retailer.name}`, label: "Official product image" }] : []; })();
  // Approved runner photos from reviews follow the official photos ("On real runners").
  const runnerPhotos = await prisma.reviewMedia.findMany({ where: { kind: "PHOTO", url: { not: null }, review: { generationId: g.id, status: "APPROVED", deletedAt: null } }, include: { review: { select: { user: { select: AUTHOR_SELECT } } } }, orderBy: [{ review: { helpfulCount: "desc" } }, { createdAt: "desc" }], take: 4 });
  slides.push(...runnerPhotos.map((m) => ({ url: m.url!, alt: m.caption || `${g.fullName} — photo from a runner's review`, credit: `Photo: ${publicAuthor(m.review.user).author}, runner review`, label: "Runner photo", cover: true, runner: true })));
  const s = g.specification;
  const prevNext = [g.previousGeneration && { ...g.previousGeneration, rel: "Previous generation" }, g.nextGeneration?.publishStatus === "PUBLISHED" && { ...g.nextGeneration, rel: "Next generation" }].filter(Boolean) as { slug: string; fullName: string; rel: string }[];

  return (
    <div className="container-x py-8">
      <TrackView id={g.id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <Breadcrumbs base={appUrl()} items={[{ name: "Running shoes", href: "/running-shoes" }, { name: brand.name, href: `/brands/${brand.slug}` }, { name: g.name }]} />
      {g.publishStatus !== "PUBLISHED" && <p className="mb-4 rounded-xl bg-warn/10 px-4 py-2 text-sm text-warn">Draft preview — this generation is awaiting approval and is not public.</p>}

      <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr]">
        {/* Gallery */}
        <section aria-label="Images" className="lg:sticky lg:top-20 lg:self-start">
          {slides.length ? <ShoeGallery slides={slides} name={g.fullName} /> : (
            <div className="card relative aspect-[4/3] overflow-hidden bg-[radial-gradient(80%_70%_at_50%_40%,rgb(var(--accent-soft)),rgb(var(--surface))_75%)]">
              <svg aria-hidden viewBox="0 0 400 300" className="absolute inset-0 h-full w-full text-accent-bright/40"><circle cx="200" cy="150" r="125" fill="none" stroke="currentColor" strokeDasharray="3 9" className="origin-center animate-[spin-slow_50s_linear_infinite]" /></svg>
              <BrandMark brand={brand.name} model={g.model.name} generation={g.generationLabel} size="lg" accent={brand.accentColor} stackMm={num(g.specification?.heelStackMm)} carbon={g.specification?.plateType === "CARBON"} />
            </div>
          )}
          {g.variants.length > 0 && (
            <div className="mt-4"><p className="label">Colourways ({g.variants.length})</p><div className="flex flex-wrap gap-1.5">{g.variants.map((v) => <Badge key={v.id}>{v.colourway}</Badge>)}</div></div>
          )}
        </section>

        {/* Summary */}
        <section>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/brands/${brand.slug}`} className="-my-1 inline-block py-1 text-sm font-semibold uppercase tracking-wider text-muted hover:text-ink">{brand.name}</Link>
            {g.generationLabel && <Badge tone="accent">Generation {g.generationLabel}</Badge>}
            <Badge>{label(g.releaseStatus)}</Badge>
            <ProvenanceBadge origin={g.dataOrigin} status={g.verificationStatus} />
            {g.isSponsored && <Badge tone="dark">Sponsored</Badge>}
          </div>
          <h1 className="mt-3 text-[44px] font-extrabold leading-[0.98] tracking-[-0.05em] sm:text-[64px]">{g.model.name}{g.generationLabel && <span className="serif font-normal italic tracking-normal text-accent"> {g.generationLabel}</span>}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            {g.releaseDate ? <span>Released {formatDate(g.releaseDate)}</span> : g.releaseYear ? <span>Released {g.releaseYear}</span> : <span>Release date not verified</span>}
            <span>{label(g.gender)}</span>
            <Stars value={g.reviewCount ? Number(g.avgRating) : null} count={g.reviewCount || undefined} />
          </div>
          <p className="mt-4 text-[15px] leading-7 text-ink/80">{intro}</p>
          {isTemplated(g.description) && <p className="mt-1.5 text-xs text-muted">Anything we have not yet confirmed from a published source is marked “Not yet verified”.</p>}

          {/* Price card */}
          {s && (
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Meter label="Drop" value={num(s.dropMm)} max={12} display={s.dropMm != null ? `${num(s.dropMm)} mm` : "Pending"} />
              <Meter label="Heel stack" value={num(s.heelStackMm)} max={50} display={s.heelStackMm != null ? `${num(s.heelStackMm)} mm` : "Pending"} />
              <Meter label="Cushioning" value={s.cushioning ? ["MINIMAL", "MODERATE", "BALANCED", "HIGH", "MAX"].indexOf(s.cushioning) + 1 : null} max={5} display={label(s.cushioning)} />
            </div>
          )}
          <div className="card mt-6 p-5 shadow-lift">
            {price ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">Lowest verified price</p>
                <div className="mt-1 flex flex-wrap items-baseline gap-3">
                  <span className="font-display text-4xl font-bold">{formatINR(price)}</span>
                  {mrp && mrp > price && <><span className="text-muted line-through">{formatINR(mrp)}</span><Badge tone="good">{Math.round((1 - price / mrp) * 100)}% off MRP</Badge></>}
                  {g.lowestObservedPrice && price <= Number(g.lowestObservedPrice) && <Badge tone="good"><Icon.TrendDown size={12} /> Lowest price we've recorded</Badge>}
                </div>
                <p className="mt-1 text-xs text-muted">at {best?.retailer.name} · checked {timeAgo(g.lastPriceCheckAt)} · source: {best?.dataSource?.name ?? "retailer feed"}</p>
              </>
            ) : (
              <>
                <p className="flex items-center gap-2 font-display text-xl font-bold"><Icon.Bag size={20} className="text-accent" /> Where to buy</p>
                <p className="mt-1 text-xs text-muted">Verified price tracking appears here once retailer data syncs — we never show estimated prices. {listings.length ? "Recorded listings are currently stale or out of stock." : ""}</p>
              </>
            )}
            {listings.length > 0 && (
              <ul className="mt-4 divide-y divide-line border-t border-line">
                {listings.map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium">{l.retailer.name}</p>
                      <p className="text-xs text-muted">{l.inStock === false || l.status === "UNAVAILABLE" ? "Out of stock" : l.inStock ? "In stock" : "Stock not reported"}{l.sizesAvailable.length ? ` · ${l.sizesAvailable.length} sizes` : ""} · checked {timeAgo(l.lastCheckedAt)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">{l.price ? formatINR(Number(l.price)) : "—"}</span>
                      <a href={`/go/${l.id}`} rel="sponsored nofollow noopener" target="_blank" className="btn-primary shine btn-sm">{l.price ? "View deal" : "View product"} <Icon.ArrowUpRight size={13} /></a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className={price ? "mt-5 border-t border-line pt-5" : "mt-4"}><WhereToBuy slug={g.slug} name={g.fullName} brand={hasBrandStore(brand.slug, brand.officialUrl) ? { slug: brand.slug, name: brand.name } : undefined} /></div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs">
              <Link href={`/price-history/${g.slug}`} className="link font-semibold">Price history{history._count ? ` · ${history._count} records` : ""} →</Link>
              <span className="text-muted">We may earn a commission from retailer links. <Link href="/affiliate-disclosure" className="underline">Disclosure</Link></span>
            </div>
          </div>

          <div className="mt-5"><ShoeActions id={g.id} slug={g.slug} name={g.fullName} sizes={sizes} currentPrice={price} /></div>

          {/* Generations */}
          {g.model.generations.length > 1 && (
            <div className="mt-8">
              <p className="label">All {g.model.name} generations</p>
              <div className="flex flex-wrap gap-1.5">
                {g.model.generations.map((x) => <Link key={x.id} href={`/shoe/${x.slug}`} aria-current={x.id === g.id ? "page" : undefined} className={`chip ${x.id === g.id ? "chip-on" : ""}`}>{x.generationLabel ?? x.name}{x.releaseYear ? ` · ${x.releaseYear}` : ""}</Link>)}
              </div>
              {prevNext.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {prevNext.map((p) => <Link key={p.slug} href={`/compare?slugs=${[p.rel.startsWith("Prev") ? p.slug : g.slug, p.rel.startsWith("Prev") ? g.slug : p.slug].join(",")}`} className="btn-ghost btn-sm">Compare with {p.rel.toLowerCase()}: {p.fullName} →</Link>)}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Specs + performance */}
      <div className="mt-16 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <Reveal as="section" className="scroll-mt-24"><div id="specs" />
          <SectionHeader title="Technical specifications" subtitle="Every value carries its source — tap a Manufacturer badge to open the page it came from. Values we haven’t confirmed yet are left blank, never guessed." />
          <SpecTable g={g} />
        </Reveal>
        <section id="performance">
          <SectionHeader title="Performance & suitability" subtitle="Intended use comes from manufacturer positioning — not lab tests." />
          <ul className="card divide-y divide-line">
            {([["daily", "Daily training"], ["long", "Long-distance training"], ["speed", "Speed workouts"], ["race", "Racing"], ["trail", "Trail running"], ["beginner", "Beginner suitability"]] as const).map(([k, l]) => {
              const s = SUIT[suitability(compareShoe, k)];
              return <li key={k} className="flex items-center justify-between px-4 py-3 text-sm"><span>{l}</span><Badge tone={s.tone}>{s.t}</Badge></li>;
            })}
          </ul>
          <div className="mt-6"><FitCard fitSizing={g.fitSizing} fitToeBox={g.fitToeBox} fitNotes={g.fitNotes} votes={votes} wide={!!g.specification?.widthOptions.some((w) => w === "WIDE" || w === "EXTRA_WIDE")} /></div>
          <div className="mt-6">
            <p className="label">Assessments</p>
            {g.assessments.length ? (
              <ul className="card divide-y divide-line">{g.assessments.map((a) => <li key={a.id} className="flex items-center justify-between gap-2 px-4 py-3 text-sm"><span className="capitalize">{a.dimension.replace("_", " ")}</span><span className="flex items-center gap-2">{a.score ? <b>{a.score}/10</b> : a.label}<ProvenanceBadge origin={a.basis} status="VERIFIED" /></span></li>)}</ul>
            ) : <p className="text-sm text-muted">No lab-measured or editorial performance assessments have been published for this generation yet. We don't present subjective ratings as measurements.</p>}
          </div>
        </section>
      </div>

      {g.videos.length > 0 && (
        <section id="videos" className="mt-16">
          <SectionHeader title="Watch" subtitle="Reviews and first looks from runners and creators." />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{g.videos.map((v) => <LiteYouTube key={v.id} id={v.videoId} title={v.title} creator={v.creator} />)}</div>
        </section>
      )}

      {igPosts.length > 0 && (
        <section id="instagram" className="mt-16">
          <SectionHeader title="Seen on our Instagram" subtitle="Posts from I’m a Runner’s Instagram that feature this shoe." action={<Link href="/instagram" className="btn-ghost btn-sm">All posts</Link>} />
          <InstagramGrid posts={igPosts} compact />
        </section>
      )}

      {/* Complete your kit */}
      <section className="mt-16">
        <SectionHeader title="Complete your kit" subtitle="Good socks and the right extras make any shoe feel better." />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GEAR.slice(0, 3).map((x) => (
            <div key={x.slug} className="card p-5"><p className="font-display text-lg font-bold">{x.title}</p><p className="mt-1 text-sm text-muted">{x.why}</p><div className="mt-3"><SearchButtons q={x.query} only={["amazon-in", "flipkart"]} /></div></div>
          ))}
        </div>
      </section>

      {/* Questions (from this shoe's own data) */}
      {faq.length > 0 && (
        <section id="faq" className="mt-16">
          <SectionHeader title={`Questions about the ${g.fullName}`} subtitle="Answered from the specifications, reviews and verified prices on this page." />
          <div className="card divide-y divide-line">
            {faq.map((f, i) => (
              <details key={i} className="group px-5 py-1 [&_summary::-webkit-details-marker]:hidden" open={i === 0}>
                <summary className="flex cursor-pointer items-center justify-between gap-4 py-3.5 font-semibold">
                  <h3 className="text-[15px]">{f.q}</h3>
                  <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-elevated text-muted transition duration-300 group-open:rotate-45 group-open:bg-accent-soft group-open:text-accent"><Icon.Plus size={14} /></span>
                </summary>
                <p className="pb-4 text-sm leading-6 text-ink/80">{f.a}{f.q.startsWith("What is the difference") && g.previousGeneration && <> <Link href={`/vs/${g.slug}-vs-${g.previousGeneration.slug}`} className="link">Compare {g.fullName} vs {g.previousGeneration.fullName}</Link>.</>}</p>
              </details>
            ))}
          </div>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }).replace(/</g, "\\u003c") }} />
        </section>
      )}

      {/* Reviews */}
      <section id="reviews" className="mt-16">
        <SectionHeader title="Runner reviews" subtitle={g.reviewCount ? `${g.reviewCount} approved review${g.reviewCount > 1 ? "s" : ""} from I’m a Runner members.` : "Genuine reviews from I’m a Runner members, moderated before publishing."} action={<ReviewForm generationId={g.id} slug={g.slug} />} />
        {communityMedia.length > 0 && <CommunityMedia items={communityMedia} shoeName={g.fullName} />}
        {reviewViews.length ? <ReviewList reviews={reviewViews} /> : <EmptyState title="No reviews yet" body={`Be the first runner to review the ${g.fullName}.`} />}
      </section>

      <MobileBuyBar slug={g.slug} name={g.fullName} price={price ? formatINR(price) : null} />
      {related.length > 0 && (
        <section className="mt-16"><SectionHeader title="Similar running shoes" /><ProductRail items={related} /></section>
      )}
    </div>
  );
}
