import type { Metadata } from "next";

const SUFFIX = " · I’m a Runner";
const MAX_TITLE = 60;

/**
 * Picks the most descriptive title that still fits in Google's ~60-character snippet.
 * Options are tried in order, first with the " · I’m a Runner" suffix, then without it.
 */
export function fitTitle(...options: string[]): Metadata["title"] {
  for (const o of options) if (o.length + SUFFIX.length <= MAX_TITLE) return o;
  for (const o of options) if (o.length <= MAX_TITLE) return { absolute: o };
  return { absolute: clip(options[options.length - 1], MAX_TITLE) };
}

/** Trims a meta description to ≤ max characters on a word boundary. */
export function clampDesc(s: string, max = 158): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : clip(t, max);
}

function clip(s: string, max: number) {
  const cut = s.slice(0, max - 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 15)).replace(/[\s,;:—–-]+$/, "") + "…";
}

/** JSON-LD script props (escaped so product names can't break out of the tag). */
export const jsonLd = (data: unknown) => ({ type: "application/ld+json", dangerouslySetInnerHTML: { __html: JSON.stringify(data).replace(/</g, "\\u003c") } });
