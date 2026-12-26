import localFont from "next/font/local";

/**
 * Self-hosted fonts through next/font: the files are preloaded and served with a size-matched fallback,
 * so text paints right away and doesn't jump when the font arrives. Only the Latin subset is loaded here;
 * the @fontsource imports in globals.css stay as a per-character fallback (e.g. ₹ from latin-ext), and the
 * browser downloads those extra files only if such a character is on the page.
 */
export const inter = localFont({
  src: "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900", style: "normal", display: "swap", variable: "--font-inter", adjustFontFallback: "Arial",
});

export const bricolage = localFont({
  src: "../node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2",
  weight: "200 800", style: "normal", display: "swap", variable: "--font-display", adjustFontFallback: "Arial",
});

export const serif = localFont({
  src: [
    { path: "../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2", weight: "400", style: "italic" },
    { path: "../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2", weight: "400", style: "normal" },
  ],
  display: "swap", variable: "--font-serif", adjustFontFallback: "Times New Roman", preload: false,
});

export const fontVars = `${inter.variable} ${bricolage.variable} ${serif.variable}`;
