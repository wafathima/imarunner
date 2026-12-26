/**
 * Weighted recommendation engine. Ranks ONLY products retrieved from the database.
 * Not medical advice; never claims injury prevention.
 */
import { z } from "zod";
import { formatINR } from "./format";

export const advisorAnswersSchema = z.object({
  experience: z.enum(["new", "beginner", "intermediate", "advanced", "competitive"]),
  weeklyKm: z.coerce.number().min(0).max(300),
  usualDistance: z.enum(["5k", "10k", "half", "marathon", "ultra"]),
  goal: z.enum(["fitness", "daily_training", "marathon_training", "speed", "racing", "trail", "recovery"]),
  surface: z.enum(["road", "trail", "treadmill", "track", "mixed"]),
  budgetMax: z.coerce.number().min(0).max(100000),
  cushioning: z.enum(["soft", "balanced", "firm", "no_preference"]),
  lightweight: z.enum(["yes", "no", "no_preference"]),
  preferredBrand: z.string().max(60).optional().nullable(),
  shoeSize: z.string().max(10).optional().nullable(),
  wideFit: z.enum(["yes", "no"]),
  support: z.enum(["neutral", "stability", "no_preference"]),
});
export type AdvisorAnswers = z.infer<typeof advisorAnswersSchema>;

export interface AdvisorCandidate {
  id: string;
  slug: string;
  fullName: string;
  brandSlug: string;
  brandName: string;
  imageUrl: string | null;
  price: number | null; // lowest verified current price
  sizesInStock: string[]; // union of sizes on verified in-stock listings
  retailerCount: number;
  spec: {
    weightGrams: number | null;
    dropMm: number | null;
    heelStackMm: number | null;
    cushioning: string | null;
    stability: string | null;
    widthOptions: string[];
    surfaces: string[];
    usages: string[];
    plateType: string | null;
  } | null;
}

export interface AdvisorResult {
  candidate: AdvisorCandidate;
  score: number;
  breakdown: Record<string, number>;
  reasons: string[];
  limitations: string[];
  suitableFor: string[];
}

const WEIGHTS = { budget: 0.18, purpose: 0.22, surface: 0.14, cushioning: 0.12, support: 0.1, weight: 0.08, mileage: 0.08, fit: 0.05, brand: 0.03 };

export function recommend(answers: AdvisorAnswers, candidates: AdvisorCandidate[], limit = 5): AdvisorResult[] {
  const results: AdvisorResult[] = [];
  for (const c of candidates) {
    const s = c.spec;
    const usages = new Set(s?.usages ?? []);
    const surfaces = new Set(s?.surfaces ?? []);
    const reasons: string[] = [];
    const limitations: string[] = [];
    const b: Record<string, number> = {};

    // Surface — hard filter for trail vs road mismatch
    const wantsTrail = answers.surface === "trail" || answers.goal === "trail";
    const isTrail = surfaces.has("TRAIL") || usages.has("TRAIL");
    if (s && wantsTrail && !isTrail && !surfaces.has("MIXED")) continue;
    if (s && !wantsTrail && isTrail && !surfaces.has("ROAD") && answers.surface !== "mixed") continue;
    b.surface = !s ? 0.3 : wantsTrail ? (isTrail ? 1 : 0.5) : surfaces.has("ROAD") || surfaces.has("TREADMILL") || !surfaces.size ? 1 : 0.6;
    if (s && b.surface >= 1) reasons.push(wantsTrail ? "Built for trail surfaces" : "Designed for road and treadmill running");

    // Budget
    if (c.price !== null) {
      if (c.price > answers.budgetMax * 1.1) continue;
      b.budget = c.price <= answers.budgetMax ? 1 : 0.5;
      reasons.push(c.price <= answers.budgetMax ? `Lowest verified price ${formatINR(c.price)} fits your budget` : `Slightly above budget at ${formatINR(c.price)}`);
    } else {
      b.budget = 0.25;
      limitations.push("No verified current price yet — budget fit can't be confirmed");
    }

    // Purpose / goal
    const goalMap: Record<AdvisorAnswers["goal"], string[]> = {
      fitness: ["DAILY", "BEGINNER"], daily_training: ["DAILY"], marathon_training: ["LONG_RUN", "DAILY"],
      speed: ["TEMPO", "INTERVALS"], racing: ["RACE"], trail: ["TRAIL"], recovery: ["RECOVERY", "LONG_RUN"],
    };
    const wanted = goalMap[answers.goal];
    const hits = wanted.filter((u) => usages.has(u));
    b.purpose = !s ? 0.2 : hits.length ? 0.6 + 0.4 * (hits.length / wanted.length) : 0.15;
    if (hits.length) reasons.push(`Intended by the manufacturer for ${hits.map((h) => h.toLowerCase().replace("_", " ")).join(" and ")}`);
    if ((answers.experience === "new" || answers.experience === "beginner") && usages.has("RACE") && !usages.has("DAILY")) {
      b.purpose *= 0.5;
      limitations.push("A race-focused shoe — usually not the best first pair for everyday running");
    }
    if (["new", "beginner"].includes(answers.experience) && usages.has("BEGINNER")) reasons.push("Commonly positioned for newer runners");

    // Cushioning
    const cush = s?.cushioning;
    const cushTarget: Record<string, string[]> = { soft: ["HIGH", "MAX"], balanced: ["BALANCED", "MODERATE", "HIGH"], firm: ["MINIMAL", "MODERATE"], no_preference: [] };
    if (answers.cushioning === "no_preference") b.cushioning = 0.7;
    else if (!cush) { b.cushioning = 0.3; limitations.push("Cushioning level not yet verified"); }
    else if (cushTarget[answers.cushioning].includes(cush)) { b.cushioning = 1; reasons.push(`${cush.toLowerCase()} cushioning matches your ${answers.cushioning} preference`); }
    else { b.cushioning = 0.25; limitations.push(`Cushioning is ${cush.toLowerCase()}, not ${answers.cushioning}`); }

    // Support
    const stab = s?.stability;
    if (answers.support === "no_preference") b.support = 0.7;
    else if (!stab) b.support = 0.3;
    else if (answers.support === "stability") {
      b.support = stab === "STABILITY" || stab === "MOTION_CONTROL" ? 1 : stab === "STABLE_NEUTRAL" ? 0.6 : 0.15;
      if (b.support >= 1) reasons.push("Includes stability features you asked for");
      else limitations.push("Neutral shoe — limited built-in stability features");
    } else b.support = stab === "NEUTRAL" || stab === "STABLE_NEUTRAL" ? 1 : 0.4;

    // Weight
    const w = s?.weightGrams ?? null;
    if (answers.lightweight === "yes") {
      b.weight = w === null ? 0.3 : w <= 230 ? 1 : w <= 270 ? 0.6 : 0.2;
      if (w !== null && w <= 230) reasons.push(`Light at ${w} g`);
      if (w !== null && w > 270) limitations.push(`Heavier than you might like (${w} g)`);
    } else b.weight = 0.7;

    // Mileage / distance
    const high = answers.weeklyKm >= 40 || ["marathon", "ultra"].includes(answers.usualDistance);
    if (high) {
      b.mileage = !s ? 0.3 : usages.has("LONG_RUN") || cush === "HIGH" || cush === "MAX" ? 1 : 0.4;
      if (b.mileage >= 1) reasons.push("Suited to higher weekly mileage and long runs");
    } else b.mileage = 0.7;

    // Fit & size
    if (answers.wideFit === "yes") {
      const wide = s?.widthOptions.some((x) => x === "WIDE" || x === "EXTRA_WIDE");
      b.fit = wide ? 1 : 0;
      if (wide) reasons.push("Offered in a wide fit"); else limitations.push("No wide-fit option recorded");
    } else b.fit = 0.7;
    if (answers.shoeSize) {
      if (c.sizesInStock.length && !c.sizesInStock.some((x) => x.replace(/\s/g, "").toLowerCase().includes(answers.shoeSize!.replace(/\s/g, "").toLowerCase())))
        limitations.push(`Size ${answers.shoeSize} not in stock at tracked retailers right now`);
      else if (!c.sizesInStock.length) limitations.push("Size availability not reported by retailers");
    }

    // Brand
    b.brand = answers.preferredBrand && answers.preferredBrand !== "any" ? (c.brandSlug === answers.preferredBrand ? 1 : 0.3) : 0.6;
    if (b.brand === 1) reasons.push(`From your preferred brand, ${c.brandName}`);
    if (!s) limitations.push("Specifications pending verification");

    const score = Object.entries(WEIGHTS).reduce((sum, [k, wt]) => sum + wt * (b[k] ?? 0), 0);
    const suitableFor = [...usages].map((u) => u.toLowerCase().replace("_", " "));
    results.push({ candidate: c, score: Math.round(score * 1000) / 10, breakdown: b, reasons: reasons.slice(0, 5), limitations: limitations.slice(0, 4), suitableFor });
  }
  return results.sort((a, z) => z.score - a.score || a.candidate.fullName.localeCompare(z.candidate.fullName)).slice(0, limit);
}
