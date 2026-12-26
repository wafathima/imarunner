import Link from "next/link";

export const BRAND = {
  name: "I’m a Runner",
  display: "I’m a Runner",
  tagline: "Find your fit. Own your stride.",
  promise: "Every runner. Every shoe. Every stride.",
} as const;

/**
 * The "I'm a Runner" mark: a runner leaning into the stride on a track arc, with a sunrise-orange head
 * that doubles as the dot of the "i". Pure SVG + CSS (see .lm-* in globals.css): limbs draw on at load,
 * and the figure strides when its parent `.group` is hovered. Respects prefers-reduced-motion.
 */
export function LogoMark({ id = "lm", className, animated = true, title }: { id?: string; className?: string; animated?: boolean; title?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={`${animated ? "lm-anim" : ""} ${className ?? ""}`} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#38bdf8" /><stop offset=".55" stopColor="#0284c7" /><stop offset="1" stopColor="#075985" /></linearGradient>
        <linearGradient id={`${id}-sun`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fdba74" /><stop offset="1" stopColor="#f97316" /></linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill={`url(#${id}-bg)`} />
      <path className="lm-track" pathLength={1} d="M3 40.5C14 35 34 35 45 40.5" fill="none" stroke="#7dd3fc" strokeOpacity=".6" strokeWidth="2" strokeLinecap="round" />
      <g className="lm-speed" fill="none" stroke="#e0f2fe" strokeOpacity=".75" strokeWidth="2" strokeLinecap="round"><path d="M5.5 19h6" /><path d="M4 25h6" /></g>
      <g className="lm-body" fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
        <path className="lm-limb" pathLength={1} d="M27.2 17.2 21.6 27.6" strokeWidth="4.8" />
        <path className="lm-limb lm-leg-f" pathLength={1} d="M21.6 27.6 29.6 30.2 28.2 38.4 31.4 39" strokeWidth="3.6" />
        <path className="lm-limb lm-leg-b" pathLength={1} d="M21.6 27.6 16.6 33.4 10.4 31.2" strokeWidth="3.6" />
        <path className="lm-limb lm-arm-f" pathLength={1} d="M26.2 19.2 32.4 22.4 36.6 18" strokeWidth="3.1" />
        <path className="lm-limb lm-arm-b" pathLength={1} d="M25.8 19.4 19.8 20.6 16.6 24.6" strokeWidth="3.1" />
      </g>
      <circle className="lm-sun" cx="31" cy="10.6" r="4.3" fill={`url(#${id}-sun)`} />
    </svg>
  );
}

/** The wordmark: "I’m a" set light, "Runner" heavy in sky blue; the apostrophe is a sunrise-orange speed mark. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`font-display font-extrabold leading-none tracking-[-0.035em] ${className ?? ""}`}>
      <span className="font-semibold text-ink/80">I<span className="text-[#ea580c]">’</span>m a </span>
      <span className="text-accent">Runner</span>
    </span>
  );
}

export function Logo({ className, id = "hd", tagline = false }: { className?: string; id?: string; tagline?: boolean }) {
  return (
    <Link href="/" className={`group inline-flex items-center gap-2.5 ${className ?? ""}`}>
      <span className="relative h-10 w-10 shrink-0 rounded-[12px] shadow-[0_8px_20px_-8px_rgb(2_132_199/0.8)] transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-105">
        <LogoMark id={id} className="h-10 w-10" />
      </span>
      <span className="flex flex-col">
        <Wordmark className="text-[20px]" />
        {tagline && <span className="mt-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">{BRAND.tagline}</span>}
      </span>
    </Link>
  );
}
