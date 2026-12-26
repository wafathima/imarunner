"use client";
/**
 * Motion primitives, dependency-free (no animation library in the page bundle).
 *
 * - Reveal / Stagger use CSS scroll-driven animations (`animation-timeline: view()`, see .rv in globals.css):
 *   no JavaScript, content is painted immediately (good for LCP and for no-JS crawlers), and browsers
 *   without support simply show the content without the effect.
 * - The interactive ones (CountUp, Tilt, Parallax, Spotlight, ScrollProgress, RotatingWords, Meter) use small
 *   rAF / IntersectionObserver hooks.
 * Everything respects `prefers-reduced-motion`.
 */
import { Children, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/** Reduced-motion preference, only after hydration (first client render must match the server HTML). */
function useReduce() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduce(mq.matches);
    on(); mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduce;
}

function useInViewOnce<T extends Element>(margin = "0px") {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    if (!("IntersectionObserver" in window)) { setInView(true); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setInView(true); io.disconnect(); } }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [inView, margin]);
  return [ref, inView] as const;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export function Reveal({ children, delay = 0, y = 22, className, as = "div" }: { children: ReactNode; delay?: number; y?: number; className?: string; as?: "div" | "section" | "li" | "span" }) {
  const Tag = as;
  return <Tag className={`rv ${className ?? ""}`} style={{ "--rv-y": `${y}px`, "--rv-d": Math.min(delay * 40, 30) } as CSSProperties}>{children}</Tag>;
}

/** Staggers direct children into view. */
export function Stagger({ children, className, y = 18 }: { children: ReactNode; className?: string; gap?: number; y?: number }) {
  return (
    <div className={className}>
      {Children.map(children, (c, i) => <div className="rv" style={{ "--rv-y": `${y}px`, "--rv-d": (i % 4) * 6 } as CSSProperties}>{c}</div>)}
    </div>
  );
}

/** Animated number that counts up when scrolled into view. */
export function CountUp({ value, duration = 1.4, format = (n: number) => Math.round(n).toLocaleString("en-IN"), className }: { value: number; duration?: number; format?: (n: number) => string; className?: string }) {
  const [ref, inView] = useInViewOnce<HTMLSpanElement>();
  const reduce = useReduce();
  const fmt = useRef(format);
  fmt.current = format;
  const [display, setDisplay] = useState(() => format(0));
  useEffect(() => {
    if (!inView) return;
    if (reduce) { setDisplay(fmt.current(value)); return; }
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / (duration * 1000)); setDisplay(fmt.current(value * easeOut(p))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, duration, reduce]);
  return <span ref={ref} className={className}>{display}</span>;
}

/** 3D tilt with a light-blue specular glare that follows the pointer (pointer devices only). */
export function Tilt({ children, className, max = 7 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReduce();
  const set = (x: number, y: number) => {
    const el = ref.current; if (!el) return;
    el.style.setProperty("--tx", `${(0.5 - y) * 2 * max}deg`); el.style.setProperty("--ty", `${(x - 0.5) * 2 * max}deg`);
    el.style.setProperty("--gx", `${x * 100}%`); el.style.setProperty("--gy", `${y * 100}%`);
  };
  return (
    <div
      ref={ref}
      className={`tilt ${/\b(absolute|fixed)\b/.test(className ?? "") ? "" : "relative "}${className ?? ""}`}
      onPointerMove={reduce ? undefined : (e) => { if (e.pointerType !== "mouse") return; const r = ref.current!.getBoundingClientRect(); set((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }}
      onPointerLeave={reduce ? undefined : () => set(0.5, 0.5)}
    >
      {children}
      <div aria-hidden className="tilt-glare pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
    </div>
  );
}

/** Thin light-blue reading-progress bar pinned to the top of the viewport. */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => { raf = 0; const h = document.documentElement; const max = h.scrollHeight - h.clientHeight; if (ref.current) ref.current.style.transform = `scaleX(${max > 0 ? h.scrollTop / max : 0})`; };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update(); window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={ref} aria-hidden className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-accent via-accent-bright to-[#c7f0ff] transition-transform duration-150 ease-out" style={{ transform: "scaleX(0)" }} />;
}

/** Cycles through words with a vertical slide. */
export function RotatingWords({ words, className, interval = 2400 }: { words: string[]; className?: string; interval?: number }) {
  const [i, setI] = useState(0);
  const reduce = useReduce();
  useEffect(() => { if (reduce) return; const t = setInterval(() => setI((x) => (x + 1) % words.length), interval); return () => clearInterval(t); }, [words.length, interval, reduce]);
  return (
    <span className={`relative inline-grid overflow-hidden align-bottom ${className ?? ""}`} aria-live="polite">
      {words.map((w, idx) => {
        const pos = idx === i ? "0%" : idx === (i - 1 + words.length) % words.length ? "-110%" : "110%";
        return <span key={w} className="col-start-1 row-start-1 whitespace-nowrap transition-[transform,opacity] duration-[650ms] ease-[cubic-bezier(.2,.7,.2,1)]" aria-hidden={idx !== i} style={{ transform: `translateY(${pos})`, opacity: idx === i ? 1 : 0 }}>{w}</span>;
      })}
    </span>
  );
}

/** Elements that drift subtly with scroll (parallax). */
export function Parallax({ children, offset = 60, className }: { children: ReactNode; offset?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReduce();
  useEffect(() => {
    const el = ref.current; if (!el || reduce) return;
    let raf = 0, visible = false;
    const update = () => { raf = 0; const r = el.getBoundingClientRect(); const vh = window.innerHeight; const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))); el.style.transform = `translate3d(0, ${offset - p * 2 * offset}px, 0)`; };
    const on = () => { if (visible && !raf) raf = requestAnimationFrame(update); };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; on(); });
    io.observe(el); window.addEventListener("scroll", on, { passive: true });
    return () => { io.disconnect(); window.removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, [offset, reduce]);
  return <div ref={ref} className={className} style={{ willChange: "transform" }}>{children}</div>;
}

/** Pointer-following soft light-blue spotlight for hero sections. */
export function Spotlight({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.parentElement; const me = ref.current;
    if (!el || !me) return;
    let raf = 0, x = -1000, y = -1000;
    const paint = () => { raf = 0; me.style.background = `radial-gradient(520px circle at ${x}px ${y}px, rgb(56 189 248 / 0.14), transparent 60%)`; };
    const move = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; const r = el.getBoundingClientRect(); x = e.clientX - r.left; y = e.clientY - r.top; if (!raf) raf = requestAnimationFrame(paint); };
    el.addEventListener("pointermove", move);
    return () => { el.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 ${className ?? ""}`} />;
}

/** Animated horizontal bar (used for spec meters). */
export function Meter({ value, max, label, display }: { value: number | null; max: number; label: string; display: string }) {
  const [ref, inView] = useInViewOnce<HTMLDivElement>();
  const reduce = useReduce();
  const pct = value === null ? 0 : Math.max(4, Math.min(100, (value / max) * 100));
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-xs"><span className="text-muted">{label}</span><span className="font-semibold tabular-nums">{display}</span></div>
      <div ref={ref} className="h-1.5 overflow-hidden rounded-full bg-elevated">
        {value !== null && <div className={`h-full rounded-full bg-gradient-to-r from-accent to-accent-bright ${reduce ? "" : "transition-[width] duration-[1100ms] ease-[cubic-bezier(.2,.7,.2,1)]"}`} style={{ width: inView || reduce ? `${pct}%` : 0 }} />}
      </div>
    </div>
  );
}
