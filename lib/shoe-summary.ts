/**
 * Unique, data-driven text for each shoe page: an intro summary and FAQ answers.
 * Every sentence comes from a field in the database (specs, categories, lineage, approved reviews, verified prices).
 * When a field is missing the sentence is left out. Nothing is guessed, and there are no medical claims.
 */

type Num = number | string | { toString(): string } | null | undefined;
export type SummaryInput = {
  fullName: string; name: string; releaseYear: number | null;
  model: { name: string; brand: { name: string } };
  categories: { category: { name: string; slug: string } }[];
  specification: { weightGrams: number | null; dropMm: Num; heelStackMm: Num; forefootStackMm: Num; cushioning: string | null; stability: string | null; plateType: string | null; surfaces: string[] } | null;
  previousGeneration: { slug: string; fullName: string } | null;
  nextGeneration: { slug: string; fullName: string; publishStatus: string } | null;
  reviewCount: number; avgRating: Num;
  lowestPrice: Num; listings: { price: Num; retailer: { name: string } }[];
};

const n = (v: Num) => (v === null || v === undefined || v === "" ? null : Number(v));
const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
const CUSH: Record<string, string> = { MINIMAL: "minimal", MODERATE: "moderate", BALANCED: "balanced", HIGH: "high", MAX: "maximum" };
const STAB: Record<string, string> = { NEUTRAL: "neutral", STABLE_NEUTRAL: "stable-neutral", STABILITY: "stability", MOTION_CONTROL: "motion-control" };
const PLATE: Record<string, string> = { CARBON: "a carbon-fibre plate", NYLON: "a nylon plate", TPU: "a TPU plate", PEBAX: "a Pebax plate", FIBERGLASS: "a fibreglass plate" };
const SURF: Record<string, string> = { ROAD: "road", TRAIL: "trail", TRACK: "track", TREADMILL: "treadmill", MIXED: "mixed-surface" };
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const inr = (v: number) => `₹${Math.round(v).toLocaleString("en-IN")}`;

/** Use labels like "daily trainers" → "daily trainer"; keeps the category names the site already uses. */
function useCases(g: SummaryInput) {
  return g.categories.map((c) => c.category.name.toLowerCase()).filter((x) => x !== "road running").slice(0, 3);
}

export function shoeSummary(g: SummaryInput): string {
  const s = g.specification;
  const brand = g.model.brand.name;
  const uses = useCases(g);
  const out: string[] = [];
  const cush = s?.cushioning ? CUSH[s.cushioning] : null;
  const stab = s?.stability ? STAB[s.stability] : null;
  const surfaces = (s?.surfaces ?? []).map((x) => SURF[x]).filter(Boolean);
  const lead = [`The ${g.fullName} is ${g.releaseYear ? `a ${g.releaseYear}` : "a"}`, stab && stab !== "neutral" ? `${stab}` : stab ? "neutral" : null, surfaces.length ? `${list(surfaces)}` : null, "running shoe from", brand].filter(Boolean).join(" ");
  out.push(`${lead}${uses.length ? `, listed here under ${list(uses)}` : ""}.`);
  const w = s?.weightGrams ?? null, d = n(s?.dropMm), h = n(s?.heelStackMm), f = n(s?.forefootStackMm);
  const specBits = [cush && `${cush} cushioning`, h !== null && f !== null ? `a ${fmt(h)} mm heel and ${fmt(f)} mm forefoot stack` : h !== null ? `a ${fmt(h)} mm heel stack` : null, d !== null && `a ${fmt(d)} mm heel-to-toe drop`, w && `a listed weight of ${w} g`].filter(Boolean) as string[];
  if (specBits.length) out.push(`It has ${list(specBits)}.`);
  if (s?.plateType && PLATE[s.plateType]) out.push(`The midsole uses ${PLATE[s.plateType]}.`);
  else if (s?.plateType === "NONE") out.push("It has no plate in the midsole.");
  if (g.previousGeneration) out.push(`It follows the ${g.previousGeneration.fullName}${g.nextGeneration?.publishStatus === "PUBLISHED" ? ` and was succeeded by the ${g.nextGeneration.fullName}` : ""}.`);
  const avg = n(g.avgRating);
  if (g.reviewCount > 0 && avg) out.push(`Runners on I’m a Runner rate it ${avg.toFixed(1)} out of 5 from ${g.reviewCount} review${g.reviewCount === 1 ? "" : "s"}.`);
  return out.join(" ");
}

/** One-line meta description from the same facts (≤ ~155 chars after clamping by the caller). */
export function shoeMetaDescription(g: SummaryInput): string {
  const s = g.specification;
  const facts = [s?.weightGrams && `${s.weightGrams} g`, n(s?.dropMm) !== null && `${fmt(n(s?.dropMm)!)} mm drop`, s?.cushioning && `${CUSH[s.cushioning]} cushioning`, s?.plateType && PLATE[s.plateType] && PLATE[s.plateType].replace(/^an? /, "")].filter(Boolean).join(", ");
  const uses = useCases(g);
  return `${g.fullName}${g.releaseYear ? ` (${g.releaseYear})` : ""} reviews, specs${facts ? ` (${facts})` : ""} and price in India${uses.length ? `. A ${uses[0].replace(/s$/, "")}` : ""}. Compare retailers and similar shoes.`;
}

export type Faq = { q: string; a: string };

export function shoeFaq(g: SummaryInput): Faq[] {
  const s = g.specification; const name = g.fullName; const out: Faq[] = [];
  const w = s?.weightGrams ?? null, d = n(s?.dropMm), h = n(s?.heelStackMm), f = n(s?.forefootStackMm);
  if (w) out.push({ q: `How much does the ${name} weigh?`, a: `The ${name} has a listed weight of ${w} g per shoe. Brands usually quote the weight of one reference size, so your size may weigh a little more or less.` });
  if (d !== null) out.push({ q: `What is the heel-to-toe drop of the ${name}?`, a: `${fmt(d)} mm${h !== null && f !== null ? `, from a ${fmt(h)} mm heel stack to a ${fmt(f)} mm forefoot stack` : ""}.` });
  const uses = useCases(g);
  if (uses.length || s?.cushioning) out.push({ q: `What kind of running is the ${name} for?`, a: [uses.length ? `It is listed under ${list(uses)}.` : null, s?.cushioning ? `It has ${CUSH[s.cushioning]} cushioning${s.stability ? ` and a ${STAB[s.stability]} ride` : ""}.` : null].filter(Boolean).join(" ") });
  if (s?.plateType) out.push({ q: `Does the ${name} have a carbon plate?`, a: s.plateType === "CARBON" ? "Yes, it has a carbon-fibre plate in the midsole." : s.plateType === "NONE" ? "No, it has no plate in the midsole." : `No carbon plate, but it uses ${PLATE[s.plateType] ?? "a plate"} in the midsole.` });
  const prices = g.listings.map((l) => ({ p: n(l.price), r: l.retailer.name })).filter((x) => x.p) as { p: number; r: string }[];
  const low = prices.sort((a, b) => a.p - b.p)[0];
  out.push({ q: `What is the price of the ${name} in India?`, a: low ? `The lowest verified price we are tracking is ${inr(low.p)} at ${low.r}. Prices change often, so check the retailer buttons on this page for today's price.` : "We haven't verified a current price yet. Use the retailer buttons on this page to see today's price on Amazon, Flipkart, Myntra and other stores." });
  if (g.previousGeneration) out.push({ q: `What is the difference between the ${name} and the ${g.previousGeneration.fullName}?`, a: `The ${name} is the newer generation. Open the side-by-side comparison to see every specification that changed.` });
  const avg = n(g.avgRating);
  if (g.reviewCount > 0 && avg) out.push({ q: `What do runners think of the ${name}?`, a: `It is rated ${avg.toFixed(1)} out of 5 from ${g.reviewCount} runner review${g.reviewCount === 1 ? "" : "s"} on I’m a Runner. Read them below, with photos and comfort, fit and sizing notes.` });
  return out;
}
