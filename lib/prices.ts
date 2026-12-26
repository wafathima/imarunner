/** Price history statistics and genuine price-drop detection. Only uses collected records. */

export interface PricePoint {
  price: number;
  mrp?: number | null;
  recordedAt: Date;
  retailerId?: string;
}

export interface PriceStats {
  current: number | null;
  previous: number | null;
  lowestObserved: number | null;
  highestObserved: number | null;
  average: number | null;
  observations: number;
  firstObservedAt: Date | null;
  lastObservedAt: Date | null;
  movementPct: number | null; // current vs previous
}

export function priceStats(points: PricePoint[]): PriceStats {
  const pts = [...points].sort((a, b) => a.recordedAt.getTime() - b.recordedAt.getTime());
  if (!pts.length) return { current: null, previous: null, lowestObserved: null, highestObserved: null, average: null, observations: 0, firstObservedAt: null, lastObservedAt: null, movementPct: null };
  const prices = pts.map((p) => p.price);
  const current = prices[prices.length - 1];
  const previous = prices.length > 1 ? prices[prices.length - 2] : null;
  return {
    current,
    previous,
    lowestObserved: Math.min(...prices),
    highestObserved: Math.max(...prices),
    average: Math.round((prices.reduce((s, p) => s + p, 0) / prices.length) * 100) / 100,
    observations: prices.length,
    firstObservedAt: pts[0].recordedAt,
    lastObservedAt: pts[pts.length - 1].recordedAt,
    movementPct: previous ? Math.round(((current - previous) / previous) * 10000) / 100 : null,
  };
}

export interface DropVerdict {
  isDrop: boolean;
  genuine: boolean;
  dropPct: number | null;
  baseline: number | null;
  reason: string;
  isLowestObserved: boolean;
}

function median(xs: number[]) {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * A drop is "genuine" when the new price is below the *median* of the trailing window
 * (default 30 days) by at least `minDropPct`, the window has enough observations spanning
 * enough days, and the price did not spike just before the "drop" (inflate-then-discount).
 */
export function detectPriceDrop(
  history: PricePoint[],
  newPrice: number,
  opts: { windowDays?: number; minDropPct?: number; minObservations?: number; minSpanDays?: number; now?: Date } = {}
): DropVerdict {
  const { windowDays = 30, minDropPct = 10, minObservations = 3, minSpanDays = 7, now = new Date() } = opts;
  const sorted = [...history].sort((a, b) => a.recordedAt.getTime() - b.recordedAt.getTime());
  const prev = sorted.length ? sorted[sorted.length - 1].price : null;
  const lowest = sorted.length ? Math.min(...sorted.map((p) => p.price)) : null;
  const isLowestObserved = lowest === null ? false : newPrice < lowest;
  if (prev === null || newPrice >= prev) {
    return { isDrop: false, genuine: false, dropPct: null, baseline: null, reason: prev === null ? "no_history" : "not_lower_than_previous", isLowestObserved };
  }
  const since = now.getTime() - windowDays * 86400_000;
  const window = sorted.filter((p) => p.recordedAt.getTime() >= since);
  const spanDays = window.length ? (window[window.length - 1].recordedAt.getTime() - window[0].recordedAt.getTime()) / 86400_000 : 0;
  const dropVsPrev = Math.round(((prev - newPrice) / prev) * 10000) / 100;
  if (window.length < minObservations || spanDays < minSpanDays) {
    return { isDrop: true, genuine: false, dropPct: dropVsPrev, baseline: prev, reason: "insufficient_history", isLowestObserved };
  }
  const baseline = median(window.map((p) => p.price));
  const dropPct = Math.round(((baseline - newPrice) / baseline) * 10000) / 100;
  // Inflate-then-discount: the recent peak sits well above the window median.
  const recent = window.slice(-3).map((p) => p.price);
  const spiked = Math.max(...recent) > baseline * 1.15 && newPrice >= baseline * (1 - minDropPct / 100);
  if (spiked) return { isDrop: true, genuine: false, dropPct, baseline, reason: "recent_price_spike", isLowestObserved };
  if (dropPct < minDropPct) return { isDrop: true, genuine: false, dropPct, baseline, reason: "below_threshold_vs_median", isLowestObserved };
  return { isDrop: true, genuine: true, dropPct, baseline, reason: "below_trailing_median", isLowestObserved };
}
