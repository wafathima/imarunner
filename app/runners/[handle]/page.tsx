import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { appUrl } from "@/lib/env";
import { clampDesc, fitTitle, jsonLd } from "@/lib/seo";
import { getPublicRunner } from "@/lib/runner-profile";
import { byMostHelpful } from "@/lib/review-rank";
import { Breadcrumbs, EmptyState } from "@/components/ui";
import { ReviewCard } from "@/components/reviews";
import { RunnerPhotos } from "@/components/runner-photos";

export const revalidate = 300;
export function generateStaticParams() { return []; }

type P = { params: Promise<{ handle: string }> };
const load = cache((handle: string) => getPublicRunner(handle));

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const r = await load((await params).handle);
  if (!r) return { title: "Runner not found", robots: { index: false } };
  const n = r.counts.reviews;
  return {
    title: fitTitle(`${r.displayName}: running shoe reviews`, `${r.displayName}’s reviews`, r.displayName),
    description: clampDesc(`${r.displayName}${r.city ? ` from ${r.city}` : ""} on I’m a Runner: ${n} approved running shoe review${n === 1 ? "" : "s"}${r.counts.photos ? ` and ${r.counts.photos} photo${r.counts.photos === 1 ? "" : "s"}` : ""}.${r.bio ? ` ${r.bio}` : ""}`),
    alternates: { canonical: `/runners/${r.handle}` },
    // A profile with no approved reviews is thin content: keep it out of search until it has some.
    robots: n ? undefined : { index: false, follow: true },
    openGraph: { type: "profile", title: `${r.displayName} · I’m a Runner`, url: `/runners/${r.handle}` },
  };
}

export default async function RunnerProfile({ params }: P) {
  const r = await load((await params).handle);
  if (!r) notFound();
  const since = new Date(r.memberSince).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const url = `${appUrl()}/runners/${r.handle}`;
  // Only what the runner chose to make public: display name, city, bio. No email, real name or ids.
  const ld = {
    "@context": "https://schema.org", "@type": "ProfilePage", url, dateCreated: r.memberSince,
    mainEntity: {
      "@type": "Person", name: r.displayName, ...(r.bio ? { description: r.bio } : {}), ...(r.city ? { homeLocation: { "@type": "Place", name: r.city } } : {}),
      interactionStatistic: [{ "@type": "InteractionCounter", interactionType: "https://schema.org/WriteAction", userInteractionCount: r.counts.reviews }],
    },
  };
  const photos = r.reviews.flatMap((rv) => rv.media.filter((m) => m.kind === "PHOTO").map((m) => ({ ...m, shoe: rv.shoe, reviewId: rv.id }))).slice(0, 36);
  const reviews = [...r.reviews].sort(byMostHelpful());
  const initial = r.displayName.trim().charAt(0).toUpperCase() || "R";
  return (
    <div className="container-x py-10">
      <script {...jsonLd(ld)} />
      <Breadcrumbs base={appUrl()} items={[{ name: "Reviews", href: "/reviews" }, { name: r.displayName }]} />
      <header className="card relative overflow-hidden p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-accent-bright/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <span aria-hidden className="grid h-20 w-20 shrink-0 place-items-center rounded-[22px] bg-gradient-to-br from-[#38bdf8] via-[#0284c7] to-[#075985] font-display text-3xl font-extrabold text-white shadow-[0_14px_30px_-12px_rgb(2_132_199/0.7)]">{initial}</span>
          <div className="min-w-0">
            <p className="eyebrow mb-1.5"><span className="h-px w-6 bg-accent-bright" />Runner profile</p>
            <h1 className="break-words font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{r.displayName}</h1>
            <p className="mt-1 text-sm text-muted">{r.city ? `${r.city} · ` : ""}Member since {since}</p>
            {r.bio && <p className="mt-3 max-w-xl break-words text-[15px] leading-relaxed text-ink/85">{r.bio}</p>}
          </div>
        </div>
        <dl className="relative mt-6 grid max-w-md grid-cols-3 gap-4 border-t border-line pt-5">
          {[["Reviews", r.counts.reviews], ["Photos", r.counts.photos], ["Helpful likes", r.counts.helpful]].map(([l, v]) => (
            <div key={l as string}><dt className="text-xs text-muted">{l}</dt><dd className="font-display text-2xl font-extrabold tracking-tight">{v}</dd></div>
          ))}
        </dl>
      </header>

      {photos.length > 0 && (
        <section className="mt-10" aria-labelledby="rp-photos">
          <h2 id="rp-photos" className="mb-4 font-display text-xl font-bold">Photos</h2>
          <RunnerPhotos items={photos} name={r.displayName} />
        </section>
      )}

      <section id="reviews" className="mt-10 scroll-mt-24" aria-labelledby="rp-reviews">
        <h2 id="rp-reviews" className="font-display text-xl font-bold">Reviews</h2>
        {reviews.length > 0 && <p className="mb-4 mt-1 text-xs text-muted">Most helpful first. Reviews with photos or videos get a small boost; sponsorship never affects order.</p>}
        {reviews.length ? (
          <div className="grid gap-6">
            {reviews.map((rv) => (
              <div key={rv.id}>
                <Link href={`/shoe/${rv.shoe.slug}#review-${rv.id}`} className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold hover:text-accent">{rv.shoe.fullName} <span aria-hidden>→</span></Link>
                <ReviewCard r={rv} />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="No published reviews yet" body={`${r.displayName}’s reviews will appear here once a moderator approves them.`} action={<Link href="/running-shoes" className="btn-ghost btn-sm">Browse running shoes</Link>} />
        )}
      </section>
      <p className="mt-10 text-xs text-muted">Runner profiles are opt-in. Everything here was made public by the runner, and only moderated reviews are shown.</p>
    </div>
  );
}
