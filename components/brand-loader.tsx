import { LogoMark } from "./logo";

/** Branded loading state: the logo runner on the move and a lap-progress track. */
export function BrandLoader({ label = "Lacing up…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center py-8" role="status" aria-live="polite">
      <div className="relative">
        <span aria-hidden className="absolute inset-0 -z-10 animate-pulse rounded-[22px] bg-accent-bright/30 blur-2xl" />
        <LogoMark id="ld" animated={false} className="lm-run h-16 w-16 drop-shadow-[0_14px_24px_rgb(2_132_199/0.45)]" />
      </div>
      <div aria-hidden className="mt-5 h-1.5 w-44 overflow-hidden rounded-full bg-accent-soft">
        <div className="lap-bar h-full w-1/3 rounded-full bg-gradient-to-r from-accent-bright via-accent to-[#f97316]" />
      </div>
      <p className="mt-3 text-sm font-medium text-muted">{label}</p>
    </div>
  );
}
