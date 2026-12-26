"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Lightbox } from "./reviews";
import { Icon } from "./icons";

export type GallerySlide = { url: string; alt: string; credit: string | null; source?: string | null; label: string; cover?: boolean; runner?: boolean };

/**
 * Shoe photo gallery: swipe (native scroll-snap) on phones, arrows and thumbnails on desktop,
 * arrow keys when focused, and a full-screen viewer on tap. The first photo loads eagerly for a fast LCP; the rest lazily.
 */
const mainCls = (s: GallerySlide) => s.cover ? "h-full w-full object-cover transition duration-700 md:group-hover:scale-105" : "h-full w-full object-contain p-8 mix-blend-multiply transition duration-700 sm:p-10 md:group-hover:scale-105 dark:mix-blend-normal";
const thumbCls = (s: GallerySlide) => s.cover ? "h-full w-full object-cover" : "h-full w-full object-contain p-2 mix-blend-multiply dark:mix-blend-normal";

export function ShoeGallery({ slides, name }: { slides: GallerySlide[]; name: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const many = slides.length > 1;

  const go = useCallback((i: number) => {
    const el = track.current; if (!el) return;
    const n = (i + slides.length) % slides.length;
    el.scrollTo({ left: n * el.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    setActive(n);
  }, [slides.length]);

  useEffect(() => {
    const el = track.current; if (!el || !many) return;
    let raf = 0;
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setActive(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))); };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => { el.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, [many]);

  const cur = slides[Math.min(active, slides.length - 1)];

  return (
    <div>
      <div className="group card relative aspect-[4/3] overflow-hidden bg-[radial-gradient(80%_70%_at_50%_40%,rgb(var(--accent-soft)),rgb(var(--surface))_75%)]">
        <svg aria-hidden viewBox="0 0 400 300" className="pointer-events-none absolute inset-0 h-full w-full text-accent-bright/40"><circle cx="200" cy="150" r="125" fill="none" stroke="currentColor" strokeDasharray="3 9" className="origin-center animate-[spin-slow_50s_linear_infinite]" /></svg>
        <div ref={track} tabIndex={many ? 0 : -1} role="region" aria-roledescription="carousel" aria-label={`Photos of ${name}`}
          onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); go(active + 1); } else if (e.key === "ArrowLeft") { e.preventDefault(); go(active - 1); } else if (e.key === "Enter") setOpen(active); }}
          className="no-scrollbar relative flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/60">
          {slides.map((s, i) => (
            <button key={s.url + i} type="button" onClick={() => setOpen(i)} aria-label={`Open ${s.label.toLowerCase()} full screen (${i + 1} of ${slides.length})`} aria-hidden={i !== active ? true : undefined} tabIndex={-1}
              className="relative h-full w-full shrink-0 snap-center snap-always cursor-zoom-in">
              {s.url.startsWith("/")
                // Our own uploads: resized WebP/AVIF per screen size via next/image (much lighter on phones)
                ? <Image src={s.url} alt={s.alt} fill draggable={false} priority={i === 0} sizes="(min-width: 1024px) 50vw, 100vw" className={mainCls(s)} />
                // eslint-disable-next-line @next/next/no-img-element
                : <img src={s.url} alt={s.alt} draggable={false} referrerPolicy="no-referrer" loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "low"} className={mainCls(s)} />}
            </button>
          ))}
        </div>

        {many && <>
          <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-surface/85 px-2.5 py-1 text-[11px] font-semibold text-ink backdrop-blur" aria-live="polite">{active + 1} / {slides.length} <span className="font-normal text-muted">· {cur.label}</span></span>
          <button type="button" onClick={() => go(active - 1)} aria-label="Previous photo" className="absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink opacity-0 shadow-md backdrop-blur transition hover:bg-surface group-hover:opacity-100 focus-visible:opacity-100 md:grid"><Icon.Arrow size={16} className="rotate-180" /></button>
          <button type="button" onClick={() => go(active + 1)} aria-label="Next photo" className="absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink opacity-0 shadow-md backdrop-blur transition hover:bg-surface group-hover:opacity-100 focus-visible:opacity-100 md:grid"><Icon.Arrow size={16} /></button>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 md:hidden" aria-hidden>{slides.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === active ? "w-5 bg-accent" : "w-1.5 bg-ink/25"}`} />)}</div>
        </>}
        <button type="button" onClick={() => setOpen(active)} aria-label="View full screen" className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-surface/85 text-ink backdrop-blur transition hover:bg-surface">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
        </button>
        {cur.credit && <span className="absolute bottom-3 right-3 hidden max-w-[60%] truncate rounded-full bg-surface/85 px-2.5 py-1 text-[11px] text-muted backdrop-blur sm:block">{cur.source ? <a href={cur.source} target="_blank" rel="noopener noreferrer" className="hover:text-accent">{cur.credit}</a> : cur.credit}</span>}
      </div>
      {cur.credit && <p className="mt-1.5 truncate text-right text-[11px] text-muted sm:hidden">{cur.credit}</p>}

      {many && (
        <ul className="mt-3 grid grid-cols-4 gap-2" aria-label="Choose a photo">
          {slides.map((s, i) => (
            <li key={s.url + i}>
              <button type="button" onClick={() => go(i)} aria-label={`Show ${s.label.toLowerCase()}`} aria-current={i === active ? "true" : undefined}
                className={`card group/t relative block aspect-square w-full overflow-hidden transition ${i === active ? "ring-2 ring-accent ring-offset-2 ring-offset-bg" : "opacity-75 hover:opacity-100"}`}>
                {s.url.startsWith("/")
                  ? <Image src={s.url} alt="" fill sizes="(min-width: 1024px) 140px, 25vw" className={thumbCls(s)} />
                  // eslint-disable-next-line @next/next/no-img-element
                  : <img src={s.url} alt="" loading="lazy" referrerPolicy="no-referrer" className={thumbCls(s)} />}
                <span className="absolute inset-x-0 bottom-0 hidden bg-gradient-to-t from-black/50 to-transparent px-1.5 pb-1 pt-3 text-left text-[10px] font-medium text-white sm:block">{s.label}</span>
                {s.runner && <span className="absolute right-1 top-1 rounded-full bg-surface/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-accent">Runner</span>}
              </button>
            </li>
          ))}
        </ul>
      )}

      {open !== null && <Lightbox items={slides.map((s, i) => ({ id: String(i), kind: "PHOTO" as const, url: s.url, youtubeId: null, caption: [s.label, s.credit].filter(Boolean).join(" · "), width: null, height: null }))} start={open} onClose={() => setOpen(null)} label={`Photos of ${name}`} />}
    </div>
  );
}
