export function formatINR(value: number | string | null | undefined, currency = "INR"): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
}

export function num(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = typeof v === "number" ? v : Number(String(v));
  return Number.isFinite(n) ? n : null;
}

export function timeAgo(date: Date | string | null | undefined): string {
  if (!date) return "never";
  const d = typeof date === "string" ? new Date(date) : date;
  const s = Math.round((Date.now() - d.getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/°/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const LABELS: Record<string, string> = {
  MINIMAL: "Minimal", MODERATE: "Moderate", BALANCED: "Balanced", HIGH: "High", MAX: "Max",
  NEUTRAL: "Neutral", STABLE_NEUTRAL: "Stable neutral", STABILITY: "Stability", MOTION_CONTROL: "Motion control",
  NONE: "None", CARBON: "Carbon", NYLON: "Nylon", TPU: "TPU", PEBAX: "Pebax", FIBERGLASS: "Fibreglass", OTHER: "Other",
  ROAD: "Road", TRAIL: "Trail", TRACK: "Track", TREADMILL: "Treadmill", MIXED: "Mixed",
  DAILY: "Daily training", LONG_RUN: "Long runs", TEMPO: "Tempo", RACE: "Racing", RECOVERY: "Recovery", INTERVALS: "Intervals", BEGINNER: "Beginner friendly",
  NARROW: "Narrow", STANDARD: "Standard", WIDE: "Wide", EXTRA_WIDE: "Extra wide",
  MEN: "Men", WOMEN: "Women", UNISEX: "Unisex",
  DEMO_SEED: "Demo seed — pending verification", OFFICIAL: "Official / manufacturer", RETAILER: "Retailer feed", LAB: "Lab measured", EDITORIAL: "Editorial assessment", USER: "User reviews", MANUAL: "Manual entry",
  VERIFIED: "Verified", PENDING: "Pending verification", UNVERIFIED: "Unverified", CONFLICT: "Conflicting sources",
  RUMOURED: "Rumoured", ANNOUNCED: "Announced", UPCOMING: "Upcoming", RELEASED: "Released", DISCONTINUED: "Discontinued",
};
export const label = (k: string | null | undefined) => (k ? LABELS[k] ?? k : "—");
