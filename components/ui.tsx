import Link from "next/link";
import clsx from "clsx";
import type { ReactNode } from "react";
import { label } from "@/lib/format";
import { Runner } from "./runner";

export const cx = clsx;

export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "accent" | "good" | "warn" | "bad" | "dark"; className?: string }) {
  const tones = {
    neutral: "bg-elevated text-ink/80 border-line",
    accent: "bg-accent-soft text-accent border-accent/20",
    good: "bg-good/10 text-good border-good/20",
    warn: "bg-warn/10 text-warn border-warn/25",
    bad: "bg-bad/10 text-bad border-bad/20",
    dark: "bg-ink text-bg border-ink",
  };
  return <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold", tones[tone], className)}>{children}</span>;
}

const ORIGIN_TONE: Record<string, "neutral" | "accent" | "good" | "warn"> = { DEMO_SEED: "warn", OFFICIAL: "good", RETAILER: "accent", LAB: "good", EDITORIAL: "neutral", USER: "neutral", MANUAL: "neutral" };
const ORIGIN_SHORT: Record<string, string> = { DEMO_SEED: "Demo · unverified", OFFICIAL: "Manufacturer", RETAILER: "Retailer", LAB: "Lab measured", EDITORIAL: "Editorial", USER: "User reviews", MANUAL: "Manual entry" };

/** Data provenance label — every displayed fact says where it came from. */
export function ProvenanceBadge({ origin, status, title }: { origin: string; status?: string | null; title?: string }) {
  const verified = status === "VERIFIED";
  return (
    <Badge tone={verified ? "good" : ORIGIN_TONE[origin] ?? "neutral"} className="font-medium">
      <span title={title ?? label(origin)}>{ORIGIN_SHORT[origin] ?? origin}{status && status !== "VERIFIED" && origin !== "DEMO_SEED" && origin !== "EDITORIAL" ? ` · ${label(status).toLowerCase()}` : ""}{verified ? " · verified" : ""}</span>
    </Badge>
  );
}

export function Stars({ value, size = 14, showValue = true, count }: { value: number | null | undefined; size?: number; showValue?: boolean; count?: number }) {
  if (!value) return <span className="text-xs text-muted">No ratings yet</span>;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Rated ${value.toFixed(1)} out of 5`}>
      <span className="flex">
        {[1, 2, 3, 4, 5].map((i) => {
          const fill = Math.max(0, Math.min(1, value - i + 1));
          return (
            <svg key={i} width={size} height={size} viewBox="0 0 20 20" aria-hidden>
              <defs><linearGradient id={`g${i}-${Math.round(fill * 100)}`}><stop offset={`${fill * 100}%`} stopColor="rgb(var(--ink))" /><stop offset={`${fill * 100}%`} stopColor="rgb(var(--line))" /></linearGradient></defs>
              <path fill={`url(#g${i}-${Math.round(fill * 100)})`} d="M10 1.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6L10 15l-5.4 3 1.2-6L1.3 7.8l6.1-.7z" />
            </svg>
          );
        })}
      </span>
      {showValue && <span className="text-xs font-semibold">{value.toFixed(1)}</span>}
      {count !== undefined && <span className="text-xs text-muted">({count})</span>}
    </span>
  );
}

export function SectionHeader({ eyebrow, title, subtitle, action }: { eyebrow?: string; title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-2"><span className="h-px w-6 bg-accent-bright" />{eyebrow}</p>}
        <h2 className="text-[28px] font-bold leading-tight sm:text-[36px]">{title}</h2>
        {subtitle && <p className="mt-2 text-sm text-muted sm:text-base">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: ReactNode; action?: ReactNode; icon?: string }) {
  return (
    <div className="card relative flex flex-col items-center overflow-hidden px-6 py-14 text-center">
      <div aria-hidden className="absolute -top-24 h-48 w-48 rounded-full bg-accent-bright/20 blur-3xl" />
      <div className="relative mb-2 text-ink"><Runner size={72} label="" /></div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {body && <div className="mt-2 max-w-md text-sm text-muted">{body}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = "Something went wrong", body, action }: { title?: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div role="alert" className="card border-bad/30 px-6 py-10 text-center">
      <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-full bg-bad/10 font-bold text-bad">!</div>
      <h3 className="font-semibold">{title}</h3>
      {body && <p className="mt-1 text-sm text-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("relative overflow-hidden rounded-xl bg-elevated", className)}><div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-accent-bright/20 to-transparent" /></div>;
}

export function CardGridSkeleton({ n = 8 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="card p-4"><Skeleton className="aspect-[4/3]" /><Skeleton className="mt-4 h-4 w-2/3" /><Skeleton className="mt-2 h-3 w-1/3" /></div>
      ))}
    </div>
  );
}

export interface Crumb { name: string; href?: string }
export function Breadcrumbs({ items, base }: { items: Crumb[]; base: string }) {
  const all = [{ name: "Home", href: "/" }, ...items];
  const ld = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: all.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, ...(c.href ? { item: `${base}${c.href}` } : {}) })) };
  return (
    <nav aria-label="Breadcrumb" className="mb-5 text-xs text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        {all.map((c, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>/</span>}
            {c.href && i < all.length - 1 ? <Link className="-my-1 inline-block py-1 hover:text-ink" href={c.href}>{c.name}</Link> : <span className="text-ink" aria-current={i === all.length - 1 ? "page" : undefined}>{c.name}</span>}
          </li>
        ))}
      </ol>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </nav>
  );
}

export function Pagination({ page, pages, hrefFor }: { page: number; pages: number; hrefFor: (p: number) => string }) {
  if (pages <= 1) return null;
  const nums = Array.from(new Set([1, page - 1, page, page + 1, pages])).filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b);
  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-1.5">
      {page > 1 && <Link href={hrefFor(page - 1)} className="btn-ghost btn-sm" rel="prev">← Prev</Link>}
      {nums.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - nums[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
          <Link href={hrefFor(n)} aria-current={n === page ? "page" : undefined} className={cx("grid h-8 min-w-8 place-items-center rounded-full px-2 text-sm font-semibold", n === page ? "bg-ink text-bg" : "hover:bg-elevated")}>{n}</Link>
        </span>
      ))}
      {page < pages && <Link href={hrefFor(page + 1)} className="btn-ghost btn-sm" rel="next">Next →</Link>}
    </nav>
  );
}

export function Stat({ label: l, value, hint, tone, href }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "good" | "warn" | "bad"; href?: string }) {
  const body = (
    <div className={cx("card h-full p-4 transition duration-300", href && "glow-border hover:-translate-y-1 hover:shadow-lift")}>
      <p className="text-xs font-medium text-muted">{l}</p>
      <p className={cx("mt-1 font-display text-[26px] font-extrabold tracking-tight tabular-nums", tone === "bad" && "text-bad", tone === "warn" && "text-warn", tone === "good" && "text-good")}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
  return href ? <Link href={href} className="block">{body}</Link> : body;
}

const STATUS: Record<string, { tone: "good" | "warn" | "bad" | "neutral" | "accent"; icon: string }> = {
  CONNECTED: { tone: "good", icon: "●" }, CONFIGURED: { tone: "accent", icon: "◐" }, NOT_CONNECTED: { tone: "neutral", icon: "○" },
  PENDING_CONFIGURATION: { tone: "warn", icon: "◔" }, ERROR: { tone: "bad", icon: "▲" }, DISABLED: { tone: "neutral", icon: "–" },
  SUCCEEDED: { tone: "good", icon: "✓" }, PARTIAL: { tone: "warn", icon: "◐" }, FAILED: { tone: "bad", icon: "✕" }, RUNNING: { tone: "accent", icon: "↻" },
  QUEUED: { tone: "neutral", icon: "…" }, SKIPPED_NOT_CONNECTED: { tone: "neutral", icon: "○" }, PENDING: { tone: "warn", icon: "◔" },
  APPROVED: { tone: "good", icon: "✓" }, REJECTED: { tone: "bad", icon: "✕" }, AUTO_APPLIED: { tone: "good", icon: "⚡" }, NEW: { tone: "accent", icon: "●" },
  INVALID: { tone: "bad", icon: "!" }, DUPLICATE: { tone: "neutral", icon: "⧉" }, IGNORED: { tone: "neutral", icon: "–" }, SUPERSEDED: { tone: "neutral", icon: "↷" },
  PUBLISHED: { tone: "good", icon: "●" }, DRAFT: { tone: "neutral", icon: "○" }, ARCHIVED: { tone: "neutral", icon: "–" }, SCHEDULED: { tone: "accent", icon: "◷" },
  ACTIVE: { tone: "good", icon: "●" }, UNAVAILABLE: { tone: "warn", icon: "○" }, BROKEN_LINK: { tone: "bad", icon: "✕" }, PENDING_MATCH: { tone: "warn", icon: "◔" }, REMOVED: { tone: "neutral", icon: "–" },
  TRIGGERED: { tone: "good", icon: "✓" }, CANCELLED: { tone: "neutral", icon: "–" }, SENT: { tone: "good", icon: "✓" },
};
/** Status always ships with an icon + text label, never colour alone. */
export function StatusPill({ status, text }: { status: string; text?: string }) {
  const s = STATUS[status] ?? { tone: "neutral" as const, icon: "•" };
  return <Badge tone={s.tone}><span aria-hidden>{s.icon}</span>{text ?? status.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</Badge>;
}

export function PageHeader({ eyebrow, title, subtitle, children }: { eyebrow?: string; title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <header className={`relative animate-rise ${title ? "mb-10" : "mb-6"}`}>
      <div aria-hidden className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-accent-bright/20 blur-3xl" />
      {eyebrow && <p className="eyebrow relative mb-3"><span className="h-px w-6 bg-accent-bright" />{eyebrow}</p>}
      {title && <h1 className="relative text-[36px] font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-[56px]">{title}</h1>}
      {subtitle && <div className="mt-3 max-w-3xl text-base text-muted sm:text-lg">{subtitle}</div>}
      {children}
    </header>
  );
}
