import Image from "next/image";
import { ATHLETE_DISCLAIMER, getAthlete, type Athlete } from "@/lib/athletes";
import { Reveal } from "./motion";

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Visible photo credit with links to the Commons file page and the licence. */
export function PhotoCredit({ a, className }: { a: Athlete; className?: string }) {
  const img = a.image;
  if (!img) return null;
  return (
    <p className={`text-[11px] leading-snug ${className ?? "text-muted"}`}>
      Photo: <a href={img.sourceUrl} {...ext} className="underline decoration-dotted underline-offset-2 hover:text-accent">{img.author}</a>,{" "}
      {img.licenceUrl ? <a href={img.licenceUrl} {...ext} className="underline decoration-dotted underline-offset-2 hover:text-accent">{img.licence}</a> : img.licence}, via Wikimedia Commons
    </p>
  );
}

function Source({ a, className }: { a: Athlete; className?: string }) {
  return <a href={a.quoteSource} {...ext} className={`underline decoration-dotted underline-offset-2 hover:text-accent ${className ?? ""}`}>{a.quoteSourceLabel}</a>;
}

/**
 * A running great's quote. Variants:
 * - band:   wide feature with photo, quote, achievement and credits
 * - card:   compact card with a small photo
 * - inline: quote and name only (no photo)
 * `tone="dark"` is for use on photos or dark panels.
 */
export function AthleteQuote({ slug, variant = "card", tone = "light", disclaimer = true, className }: { slug: string; variant?: "band" | "card" | "inline"; tone?: "light" | "dark"; disclaimer?: boolean; className?: string }) {
  const a = getAthlete(slug);
  if (!a) return null;
  const img = a.image;

  if (variant === "inline") {
    const dark = tone === "dark";
    return (
      <figure className={className}>
        <blockquote className={`serif text-2xl italic leading-tight sm:text-3xl ${dark ? "text-white" : "text-ink"}`}>“{a.quote}”</blockquote>
        <figcaption className={`mt-2 text-xs ${dark ? "text-white/75" : "text-muted"}`}>
          <span className={`font-semibold ${dark ? "text-white" : "text-ink"}`}>{a.name}</span> · {a.discipline}, {a.country} · <Source a={a} />
          {disclaimer && <span className="mt-1 block">{ATHLETE_DISCLAIMER}</span>}
        </figcaption>
      </figure>
    );
  }

  if (variant === "card") {
    return (
      <Reveal className={className}>
        <figure className="card relative flex gap-4 overflow-hidden p-5 sm:gap-5 sm:p-6">
          <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-accent-bright/15 blur-2xl" />
          {img ? (
            <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-elevated sm:h-28 sm:w-24">
              <Image src={img.src} alt={img.alt} fill sizes="96px" className="object-cover" style={{ objectPosition: img.focus ?? "50% 50%" }} />
            </div>
          ) : (
            <span aria-hidden className="serif grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-accent-soft text-4xl italic text-accent">“</span>
          )}
          <div className="relative min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">From a running great</p>
            <blockquote className="serif mt-1.5 text-xl italic leading-snug text-ink sm:text-2xl">“{a.quote}”</blockquote>
            <figcaption className="mt-2 text-xs text-muted">
              <span className="font-semibold text-ink">{a.name}</span> · {a.achievement}
              <span className="mt-1 block">Source: <Source a={a} /></span>
              {img && <PhotoCredit a={a} className="mt-0.5 text-muted" />}
              {disclaimer && <span className="mt-1 block">{ATHLETE_DISCLAIMER}</span>}
            </figcaption>
          </div>
        </figure>
      </Reveal>
    );
  }

  // band
  return (
    <Reveal as="section" className={className}>
      <figure className="relative grid overflow-hidden rounded-[32px] border border-line bg-surface shadow-card md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="relative min-h-[300px] overflow-hidden bg-elevated md:min-h-[420px]">
          {img && <Image src={img.src} alt={img.alt} fill sizes="(min-width:768px) 40vw, 100vw" className="object-cover transition duration-[1.6s] hover:scale-105" style={{ objectPosition: img.focus ?? "50% 50%" }} />}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#04223a]/55 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:via-transparent md:to-[#04223a]/10" />
        </div>
        <div className="relative flex flex-col justify-center p-7 sm:p-10 lg:p-14">
          <span aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent-bright/20 blur-3xl" />
          <span aria-hidden className="serif absolute right-8 top-2 select-none text-[140px] leading-none text-accent/15">”</span>
          <p className="relative text-xs font-semibold uppercase tracking-[0.18em] text-accent">{a.discipline} · {a.country}</p>
          <blockquote className="serif relative mt-4 text-[34px] italic leading-[1.05] text-ink sm:text-5xl">“{a.quote}”</blockquote>
          <figcaption className="relative mt-6">
            <p className="font-display text-xl font-bold">{a.name}</p>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">{a.achievement}</p>
            <div className="mt-5 space-y-1 border-t border-line pt-4 text-[11px] text-muted">
              <p>Quote source: <Source a={a} /></p>
              <PhotoCredit a={a} />
              {disclaimer && <p>{ATHLETE_DISCLAIMER}</p>}
            </div>
          </figcaption>
        </div>
      </figure>
    </Reveal>
  );
}
