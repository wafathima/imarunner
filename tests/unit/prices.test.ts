import { describe, expect, it } from "vitest";
import { detectPriceDrop, priceStats } from "@/lib/prices";

const day = 86400_000;
const now = new Date("2026-11-20T12:00:00Z");
const pts = (vals: number[], spacingDays = 3) => vals.map((v, i) => ({ price: v, recordedAt: new Date(now.getTime() - (vals.length - i) * spacingDays * day) }));

describe("price statistics", () => {
  it("uses only recorded points", () => {
    const s = priceStats(pts([10000, 9500, 11000, 9000]));
    expect(s).toMatchObject({ current: 9000, previous: 11000, lowestObserved: 9000, highestObserved: 11000, average: 9875, observations: 4 });
    expect(s.movementPct).toBe(-18.18);
  });
  it("returns nulls with no data (never invents a price)", () => {
    expect(priceStats([])).toMatchObject({ current: null, lowestObserved: null, average: null, observations: 0 });
  });
});

describe("genuine price-drop detection", () => {
  it("genuine: well below the trailing median with enough history", () => {
    const v = detectPriceDrop(pts([12000, 12000, 11800, 12000, 12000]), 9999, { now });
    expect(v).toMatchObject({ isDrop: true, genuine: true, reason: "below_trailing_median" });
    expect(v.dropPct).toBeGreaterThan(15);
    expect(v.isLowestObserved).toBe(true);
  });
  it("not genuine: insufficient history", () => {
    expect(detectPriceDrop(pts([12000]), 9000, { now })).toMatchObject({ isDrop: true, genuine: false, reason: "insufficient_history" });
  });
  it("not genuine: inflate-then-discount pattern", () => {
    const v = detectPriceDrop(pts([10000, 10000, 10000, 10000, 14000]), 9800, { now });
    expect(v.genuine).toBe(false);
    expect(v.reason).toBe("recent_price_spike");
  });
  it("not genuine: small dip below threshold", () => {
    expect(detectPriceDrop(pts([10000, 10000, 10000, 10000]), 9600, { now }).reason).toBe("below_threshold_vs_median");
  });
  it("not a drop when price rises or no history", () => {
    expect(detectPriceDrop(pts([10000, 10000]), 11000, { now }).isDrop).toBe(false);
    expect(detectPriceDrop([], 9000, { now }).reason).toBe("no_history");
  });
  it("ignores stale points outside the window", () => {
    const old = [{ price: 20000, recordedAt: new Date(now.getTime() - 90 * day) }, ...pts([10000, 10000, 10000, 10000])];
    expect(detectPriceDrop(old, 9500, { now }).baseline).toBe(10000);
  });
});
