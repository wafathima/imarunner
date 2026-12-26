import { ShoeArt } from "./shoe-art";

/**
 * Shown when a shoe has no licensed product photo yet. Deliberately NOT a fake product
 * image: an abstract silhouette (midsole drawn from the recorded stack height, dashed line
 * for a carbon plate) tinted in the brand colour, clearly labelled as an illustration.
 *  - "md" (product cards): silhouette + small wordmark — the model name is printed below.
 *  - "sm"/"lg": silhouette + wordmark + model (used where no caption exists).
 */
type Props = { brand: string; model: string; generation?: string | null; className?: string; size?: "sm" | "md" | "lg"; accent?: string | null; stackMm?: number | null; carbon?: boolean };

export function BrandMark({ brand, model, generation, className, size = "md", accent, stackMm, carbon }: Props) {
  const word = brand.replace(/ \/ .*$/, "").replace(" Degrees", "°");
  const full = `${brand} ${model}${generation ? ` ${generation}` : ""}`;
  const art = <ShoeArt seed={full} accent={accent} stackMm={stackMm} carbon={carbon} label={`Illustration of ${full} — product photo not yet available`} className="h-auto w-full drop-shadow-[0_18px_22px_rgb(2_132_199/0.16)]" />;
  const tag = <span className="rounded-full border border-line/80 bg-surface/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted backdrop-blur">Illustration</span>;

  if (size === "md") {
    return (
      <div className={`relative flex h-full w-full flex-col items-center justify-center ${className ?? ""}`}>
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-[16%] select-none text-center font-display text-[clamp(40px,6vw,64px)] font-extrabold uppercase leading-none tracking-[-0.06em] text-ink/[0.05]">{word}</span>
        <div className="relative w-[76%] translate-y-1">{art}</div>
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-ink/45">{word}</span>
          {tag}
        </div>
      </div>
    );
  }
  return (
    <div className={`relative flex h-full w-full flex-col items-center justify-center ${className ?? ""}`}>
      <div className={size === "lg" ? "w-[66%] max-w-[380px]" : "w-[70%] max-w-[220px]"}>{art}</div>
      <span className="mt-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">{word}</span>
      <span className={`mt-1 text-center font-display font-extrabold leading-tight tracking-[-0.035em] ${size === "lg" ? "text-3xl sm:text-4xl" : "text-lg"}`}>{model}{generation ? <span className="serif font-normal italic text-accent"> {generation}</span> : null}</span>
      <div className="mt-3">{tag}</div>
    </div>
  );
}
