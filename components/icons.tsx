/** I’m a Runner icon set — 24px, 1.75 stroke, rounded. Replaces emoji/unicode glyphs everywhere. */
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 18, p: SVGProps<SVGSVGElement>) => ({ width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, ...p });

export const Icon = {
  Search: ({ size, ...p }: P) => <svg {...base(size, p)}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>,
  Bell: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10.3 20a1.9 1.9 0 0 0 3.4 0" /></svg>,
  Heart: ({ size, filled, ...p }: P & { filled?: boolean }) => <svg data-icon="heart" {...base(size, p)} fill={filled ? "currentColor" : "none"}><path d="M19.5 12.6 12 20l-7.5-7.4A5 5 0 1 1 12 6.1a5 5 0 1 1 7.5 6.5Z" /></svg>,
  Compare: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M8 3 4 7l4 4" /><path d="M4 7h16" /><path d="m16 21 4-4-4-4" /><path d="M20 17H4" /></svg>,
  Share: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" /><path d="m16 6-4-4-4 4" /><path d="M12 2v13" /></svg>,
  Arrow: ({ size, ...p }: P) => <svg data-icon="arrow" {...base(size, p)}><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></svg>,
  ArrowUpRight: ({ size, ...p }: P) => <svg data-icon="arrow-out" {...base(size, p)}><path d="M7 17 17 7" /><path d="M8 7h9v9" /></svg>,
  Check: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>,
  Plus: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M12 5v14M5 12h14" /></svg>,
  X: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M18 6 6 18M6 6l12 12" /></svg>,
  Menu: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M4 7h16M4 12h16M4 17h10" /></svg>,
  Filter: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M4 6h16M7 12h10M10 18h4" /></svg>,
  Sparkle: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M12 3c.6 4.4 2.6 6.4 7 7-4.4.6-6.4 2.6-7 7-.6-4.4-2.6-6.4-7-7 4.4-.6 6.4-2.6 7-7Z" /><path d="M19 15c.2 1.6 1 2.4 2.5 2.5-1.5.2-2.3 1-2.5 2.5-.2-1.5-1-2.3-2.5-2.5 1.5-.1 2.3-.9 2.5-2.5Z" /></svg>,
  Bolt: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" /></svg>,
  Road: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M5 21 9 3M19 21 15 3M12 5v2M12 11v2M12 17v2" /></svg>,
  Mountain: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="m3 20 6.5-11 4 6.5 2.5-4L21 20Z" /><path d="m8 11.5 1.5 1.5 1.5-1.5" /></svg>,
  Clock: ({ size, ...p }: P) => <svg {...base(size, p)}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5M10 2h4" /></svg>,
  Medal: ({ size, ...p }: P) => <svg {...base(size, p)}><circle cx="12" cy="15" r="6" /><path d="M8.5 9.8 6 2h4l2 5 2-5h4l-2.5 7.8" /><path d="m12 12.5.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3Z" /></svg>,
  Gauge: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M4 18a9 9 0 1 1 16 0" /><path d="m12 13 4-5" /><circle cx="12" cy="13" r="1.2" /></svg>,
  Shield: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6Z" /><path d="m9 12 2 2 4-4" /></svg>,
  Balance: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M12 4v16M5 20h14M5 8h14" /><path d="m5 8-3 6a3 3 0 0 0 6 0Zm14 0-3 6a3 3 0 0 0 6 0Z" /></svg>,
  Feather: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M20 4c-8 0-14 5-14 13v3" /><path d="M20 4c0 7-4 12-11 12" /><path d="M6 14h7" /></svg>,
  Cloud: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 10a4 4 0 0 1-.5 8Z" /></svg>,
  Seedling: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M12 21v-9" /><path d="M12 12C12 7 8 5 4 5c0 5 3 7 8 7Z" /><path d="M12 14c0-4 3-6 8-6 0 4-3 6-8 6Z" /></svg>,
  Moon: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" /></svg>,
  Sun: ({ size, ...p }: P) => <svg {...base(size, p)}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>,
  Auto: ({ size, ...p }: P) => <svg {...base(size, p)}><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" /></svg>,
  Rupee: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M6 4h12M6 9h12M8 4c4 0 6 2 6 4.5S12 13 8 13h-.5L15 20" /></svg>,
  TrendDown: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="m3 7 7 7 4-4 7 7" /><path d="M15 17h6v-6" /></svg>,
  Chart: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M4 20V4M4 20h16" /><path d="m7 15 4-4 3 3 5-6" /></svg>,
  Star: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 2.8 1.1-6.1-4.5-4.3 6.1-.8Z" /></svg>,
  Book: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2Z" /><path d="M4 19V5M8 7h7" /></svg>,
  Tag: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M3 12V4h8l10 10-8 8Z" /><circle cx="7.5" cy="8.5" r="1.2" /></svg>,
  Bag: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M5 8h14l-1 13H6Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>,
  User: ({ size, ...p }: P) => <svg {...base(size, p)}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>,
  Info: ({ size, ...p }: P) => <svg {...base(size, p)}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>,
  Ruler: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="m3 17 14-14 4 4L7 21Z" /><path d="m7 13 2 2M10 10l2 2M13 7l2 2" /></svg>,
  Layers: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="m12 3 9 5-9 5-9-5Z" /><path d="m3 13 9 5 9-5" /></svg>,
  Wide: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M3 12h18M6 9l-3 3 3 3M18 9l3 3-3 3" /></svg>,
  Image: ({ size, ...p }: P) => <svg {...base(size, p)}><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="m21 16-5-5-9 9" /></svg>,
  External: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>,
  Logout: ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" /></svg>,
};

const CATEGORY_ICON: Record<string, (p: P) => React.ReactNode> = {
  "daily-trainers": Icon.Clock, "road-running": Icon.Road, "trail-running": Icon.Mountain, "marathon-training": Icon.Medal, "racing-shoes": Icon.Bolt,
  "tempo-training": Icon.Gauge, "stability-shoes": Icon.Shield, "neutral-shoes": Icon.Balance, "beginner-shoes": Icon.Seedling, "recovery-shoes": Icon.Cloud,
  "super-trainers": Icon.Sparkle, "carbon-plated": Icon.Layers, "max-cushion": Icon.Cloud, "wide-fit": Icon.Wide,
};
export function CategoryIcon({ slug, size = 20 }: { slug: string; size?: number }) {
  const C = CATEGORY_ICON[slug] ?? Icon.Sparkle;
  return <>{C({ size })}</>;
}
