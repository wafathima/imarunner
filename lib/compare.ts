/** Comparison engine — transparent, needs-based; never declares a universal winner. */
import { label } from "./format";

export interface CompareShoe {
  id: string;
  slug: string;
  fullName: string;
  brand: string;
  generationLabel: string | null;
  releaseYear: number | null;
  price: number | null; // lowest verified current price
  avgRating: number | null;
  reviewCount: number;
  spec: {
    weightGrams: number | null;
    heelStackMm: number | null;
    forefootStackMm: number | null;
    dropMm: number | null;
    cushioning: string | null;
    stability: string | null;
    upperMaterial: string | null;
    midsoleMaterial: string | null;
    midsoleTechnology: string | null;
    outsoleMaterial: string | null;
    widthOptions: string[];
    surfaces: string[];
    usages: string[];
    plateType: string | null;
    waterproof: boolean | null;
  } | null;
}

export type Suitability = "designed" | "suitable" | "not_designed" | "unknown";

export interface CompareRow {
  key: string;
  group: "General" | "Specifications" | "Performance";
  label: string;
  values: string[];
  differs: boolean;
  highlight?: number[]; // indexes of notable values (e.g. lightest)
  highlightLabel?: string;
}

const show = (v: unknown, unit = "") => (v === null || v === undefined || v === "" ? "—" : `${v}${unit}`);

export function suitability(s: CompareShoe, use: "daily" | "long" | "speed" | "race" | "trail" | "beginner"): Suitability {
  const sp = s.spec;
  if (!sp || (!sp.usages.length && !sp.surfaces.length)) return "unknown";
  const u = new Set(sp.usages), surf = new Set(sp.surfaces);
  switch (use) {
    case "daily": return u.has("DAILY") ? "designed" : u.has("LONG_RUN") || u.has("RECOVERY") ? "suitable" : "not_designed";
    case "long": return u.has("LONG_RUN") ? "designed" : u.has("DAILY") && (sp.cushioning === "HIGH" || sp.cushioning === "MAX") ? "suitable" : "not_designed";
    case "speed": return u.has("TEMPO") || u.has("INTERVALS") ? "designed" : u.has("RACE") ? "suitable" : "not_designed";
    case "race": return u.has("RACE") ? "designed" : u.has("TEMPO") ? "suitable" : "not_designed";
    case "trail": return surf.has("TRAIL") || u.has("TRAIL") ? "designed" : surf.has("MIXED") ? "suitable" : "not_designed";
    case "beginner": return u.has("BEGINNER") ? "designed" : u.has("DAILY") && sp.plateType !== "CARBON" ? "suitable" : "not_designed";
  }
}

const SUIT_LABEL: Record<Suitability, string> = { designed: "Designed for", suitable: "Suitable", not_designed: "Not designed for", unknown: "Not enough data" };

function extremeIdx(vals: (number | null)[], mode: "min" | "max"): number[] {
  const present = vals.filter((v): v is number => v !== null);
  if (present.length < 2) return [];
  const target = mode === "min" ? Math.min(...present) : Math.max(...present);
  if (present.every((v) => v === target)) return [];
  return vals.map((v, i) => (v === target ? i : -1)).filter((i) => i >= 0);
}

export function buildComparison(shoes: CompareShoe[]) {
  if (shoes.length < 2 || shoes.length > 4) throw new Error("Comparison requires between 2 and 4 shoes");
  const rows: CompareRow[] = [];
  const add = (group: CompareRow["group"], key: string, lbl: string, values: string[], extra: Partial<CompareRow> = {}) =>
    rows.push({ group, key, label: lbl, values, differs: new Set(values).size > 1, ...extra });

  const prices = shoes.map((s) => s.price);
  const weights = shoes.map((s) => s.spec?.weightGrams ?? null);
  add("General", "brand", "Brand", shoes.map((s) => s.brand));
  add("General", "generation", "Generation", shoes.map((s) => show(s.generationLabel)));
  add("General", "releaseYear", "Release year", shoes.map((s) => show(s.releaseYear)));
  add("General", "price", "Lowest verified price", shoes.map((s) => (s.price === null ? "No verified price" : `₹${s.price.toLocaleString("en-IN")}`)), { highlight: extremeIdx(prices, "min"), highlightLabel: "Lowest verified price" });
  add("General", "rating", "User rating", shoes.map((s) => (s.avgRating && s.reviewCount ? `${s.avgRating.toFixed(1)} (${s.reviewCount})` : "No reviews yet")));

  add("Specifications", "weight", "Weight", weights.map((w) => show(w, " g")), { highlight: extremeIdx(weights, "min"), highlightLabel: "Lightest" });
  add("Specifications", "stack", "Stack (heel / forefoot)", shoes.map((s) => (s.spec?.heelStackMm != null ? `${s.spec.heelStackMm} / ${s.spec.forefootStackMm ?? "—"} mm` : "—")));
  add("Specifications", "drop", "Heel-to-toe drop", shoes.map((s) => show(s.spec?.dropMm, " mm")));
  add("Specifications", "cushioning", "Cushioning", shoes.map((s) => label(s.spec?.cushioning)));
  add("Specifications", "stability", "Stability", shoes.map((s) => label(s.spec?.stability)));
  add("Specifications", "plate", "Plate", shoes.map((s) => label(s.spec?.plateType)));
  add("Specifications", "upper", "Upper", shoes.map((s) => show(s.spec?.upperMaterial)));
  add("Specifications", "midsole", "Midsole", shoes.map((s) => show(s.spec?.midsoleTechnology ?? s.spec?.midsoleMaterial)));
  add("Specifications", "outsole", "Outsole", shoes.map((s) => show(s.spec?.outsoleMaterial)));
  add("Specifications", "width", "Width options", shoes.map((s) => (s.spec?.widthOptions.length ? s.spec.widthOptions.map(label).join(", ") : "—")));
  add("Specifications", "surface", "Running surface", shoes.map((s) => (s.spec?.surfaces.length ? s.spec.surfaces.map(label).join(", ") : "—")));

  const uses: Array<[Parameters<typeof suitability>[1], string]> = [["daily", "Daily training"], ["long", "Long-distance training"], ["speed", "Speed workouts"], ["race", "Racing"], ["trail", "Trail running"], ["beginner", "Beginner suitability"]];
  for (const [u, l] of uses) add("Performance", `use_${u}`, l, shoes.map((s) => SUIT_LABEL[suitability(s, u)]));

  // Pairwise deltas vs the first shoe
  const base = shoes[0];
  const deltas = shoes.slice(1).map((s) => ({
    id: s.id,
    name: s.fullName,
    weightDiffG: base.spec?.weightGrams != null && s.spec?.weightGrams != null ? s.spec.weightGrams - base.spec.weightGrams : null,
    priceDiff: base.price != null && s.price != null ? s.price - base.price : null,
  }));

  const pros: string[][] = shoes.map(() => []);
  const cons: string[][] = shoes.map(() => []);
  extremeIdx(weights, "min").forEach((i) => pros[i].push("Lightest in this comparison"));
  extremeIdx(weights, "max").forEach((i) => cons[i].push("Heaviest in this comparison"));
  extremeIdx(prices, "min").forEach((i) => pros[i].push("Lowest verified price here"));
  const stacks = shoes.map((s) => s.spec?.heelStackMm ?? null);
  extremeIdx(stacks, "max").forEach((i) => pros[i].push("Most cushioning stack"));
  extremeIdx(stacks, "min").forEach((i) => pros[i].push("Lowest stack — more ground feel"));
  shoes.forEach((s, i) => {
    if (s.spec?.plateType === "CARBON") { pros[i].push("Carbon plate for propulsion"); cons[i].push("Carbon plate can feel stiff for easy runs"); }
    if (s.spec?.widthOptions.includes("WIDE")) pros[i].push("Available in wide fit");
    if (s.spec?.stability === "STABILITY" || s.spec?.stability === "MOTION_CONTROL") pros[i].push("Stability features for runners who want support");
    if (s.price === null) cons[i].push("No verified current price");
    if (!s.spec) cons[i].push("Specifications pending verification");
  });

  const summary: string[] = [];
  const lightest = extremeIdx(weights, "min");
  if (lightest.length === 1) summary.push(`${shoes[lightest[0]].fullName} is the lightest of the group.`);
  const cheapest = extremeIdx(prices, "min");
  if (cheapest.length === 1) summary.push(`${shoes[cheapest[0]].fullName} has the lowest verified price right now.`);
  const racers = shoes.filter((s) => suitability(s, "race") === "designed");
  if (racers.length && racers.length < shoes.length) summary.push(`${racers.map((s) => s.fullName).join(", ")} ${racers.length > 1 ? "are" : "is"} built for racing; the others prioritise training.`);
  summary.push("There is no single winner — the right pick depends on your distance, pace, surface and fit preferences.");

  // "Best value" is shown only when every shoe has a verified price; it is defined transparently.
  const bestValue = prices.every((p) => p !== null) && cheapest.length === 1 ? { index: cheapest[0], definition: "Lowest verified current price in this comparison — check intended use before treating it as better value" } : null;

  return { rows, deltas, pros, cons, summary, bestValue };
}
