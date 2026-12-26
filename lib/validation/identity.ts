/**
 * Product identity parsing: brand detection, model/generation extraction and duplicate
 * detection. Pure functions — no DB access — so they can be unit tested and reused by
 * every connector.
 */

export interface BrandRef {
  slug: string;
  name: string;
  aliases?: string[];
}

export interface ModelRef {
  id: string;
  brandSlug: string;
  name: string;
}

export interface ParsedIdentity {
  brandSlug: string | null;
  model: string | null;
  modelId: string | null;
  generationLabel: string | null;
  generationNumber: number | null;
  gender: "MEN" | "WOMEN" | "UNISEX" | null;
  colourway: string | null;
  isRunningShoe: boolean;
  confidence: number;
  normalizedTitle: string;
  issues: string[];
}

export const DEFAULT_BRAND_ALIASES: Record<string, string[]> = {
  nike: ["nike"],
  adidas: ["adidas"],
  asics: ["asics"],
  puma: ["puma"],
  "new-balance": ["new balance", "newbalance", "nb fresh foam", "fuelcell"],
  brooks: ["brooks"],
  hoka: ["hoka", "hoka one one"],
  saucony: ["saucony"],
  on: ["cloudmonster", "cloudsurfer", "cloudboom", "cloudflow", "cloudeclipse"],
  mizuno: ["mizuno"],
  skechers: ["skechers"],
  reebok: ["reebok"],
  "decathlon-kalenji": ["kalenji", "kiprun", "decathlon"],
  "under-armour": ["under armour", "underarmour"],
  altra: ["altra"],
  "li-ning": ["li-ning", "li ning", "lining"],
  "361-degrees": ["361 degrees", "361°", "361 degree", "361-degrees"],
};

const NON_RUNNING = /\b(sandal|slipper|flip[- ]?flop|slide|boot(?!s? ?camp)|football|cricket|basketball|tennis|badminton|golf|hiking boot|sneaker(?!s? for running)|lifestyle|walking shoe|school shoe|formal|loafer|socks?|t-?shirt|shorts|cap|backpack)\b/i;
const RUNNING_HINT = /\b(run|running|runner|marathon|trail|race|racing|jog|jogging|trainer)\b/i;

const GENDER_PATTERNS: Array<[RegExp, ParsedIdentity["gender"]]> = [
  [/\b(women'?s?|womens|ladies|female|wmns|w)\b/i, "WOMEN"],
  [/\b(men'?s?|mens|male|m)\b/i, "MEN"],
  [/\bunisex\b/i, "UNISEX"],
];

export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[™®©]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Remove retailer noise: sizes, style codes, colour suffixes, generic phrases. */
export function stripNoise(title: string): { core: string; colourway: string | null } {
  let t = title.replace(/[™®©]/g, "");
  let colourway: string | null = null;
  const dash = t.match(/\s[-–|]\s([A-Za-z][A-Za-z/ ,&]+)$/);
  if (dash && (/\//.test(dash[1]) || (dash[1].split(" ").length <= 4 && !RUNNING_HINT.test(dash[1])))) {
    colourway = dash[1].trim();
    t = t.slice(0, dash.index);
  }
  t = t
    .replace(/\(([A-Z0-9]{2,}[- ]?[A-Z0-9]{2,})\)/g, " ") // (FD2722-002)
    .replace(/\b(uk|us|eu|euro|ind|size)\s*[-:]?\s*\d{1,2}(\.\d)?\b/gi, " ")
    .replace(/\b(road|trail)?\s*running\s*shoes?\b/gi, " ")
    .replace(/\b(sports?|athletic|performance)\s*shoes?\b/gi, " ")
    .replace(/\bshoes?\b/gi, " ")
    .replace(/\b(women'?s?|womens|men'?s?|mens|unisex|ladies|wmns)\b/gi, " ")
    .replace(/[,|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return { core: t, colourway };
}

export function detectBrand(title: string, brands: BrandRef[]): BrandRef | null {
  const t = ` ${normalizeText(title)} `;
  let best: { b: BrandRef; len: number; pos: number } | null = null;
  for (const b of brands) {
    const aliases = [b.name, ...(b.aliases ?? DEFAULT_BRAND_ALIASES[b.slug] ?? [])].map(normalizeText);
    for (const a of aliases) {
      // "on" is ambiguous; only accept it as the first word.
      if (a === "on") continue;
      const re = new RegExp(`(^|[^a-z0-9])${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`);
      const m = t.match(re);
      if (m && m.index !== undefined) {
        if (!best || m.index < best.pos || (m.index === best.pos && a.length > best.len)) best = { b, len: a.length, pos: m.index };
      }
    }
    if (b.slug === "on" && /^\s*on\s+(cloud|running)/i.test(title)) return b;
  }
  return best?.b ?? null;
}

/**
 * Extract model + generation from the title remainder.
 * Handles "Pegasus 41", "Gel-Nimbus 26", "Fresh Foam X 1080v14", "Clifton 9",
 * "Endorphin Speed 4", "Adizero Adios Pro 3", "Ultraboost Light" (no generation).
 */
export function extractModelGeneration(
  core: string,
  brand: BrandRef | null,
  knownModels: ModelRef[] = []
): { model: string | null; modelId: string | null; generationLabel: string | null; generationNumber: number | null } {
  let rest = ` ${normalizeText(core)} `;
  if (brand) {
    for (const a of [brand.name, ...(brand.aliases ?? DEFAULT_BRAND_ALIASES[brand.slug] ?? [])]) {
      rest = rest.replace(new RegExp(`(^|\\s)${normalizeText(a).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\s|$)`, "g"), " ");
    }
  }
  rest = rest.replace(/\s+/g, " ").trim();

  // Prefer the longest known model for this brand.
  const candidates = knownModels
    .filter((m) => !brand || m.brandSlug === brand.slug)
    .sort((a, b) => b.name.length - a.name.length);
  for (const m of candidates) {
    const mn = normalizeText(m.name);
    const idx = rest.indexOf(mn);
    if (idx >= 0) {
      const after = rest.slice(idx + mn.length);
      const g = after.match(/^\s*(v\s?\d{1,2}|\d{1,2}(?:\.\d)?)(?![a-z0-9])/i);
      const label = g ? g[1].replace(/\s/g, "") : null;
      return { model: m.name, modelId: m.id, generationLabel: label, generationNumber: label ? parseInt(label.replace(/^v/i, ""), 10) : null };
    }
  }

  // Heuristic: "<model words> <gen>" where gen is v14 / 14 / 1080v14.
  const nbStyle = rest.match(/^(.*?\b\d{3,4})v(\d{1,2})\b/);
  if (nbStyle) {
    return { model: titleCase(nbStyle[1].trim()), modelId: null, generationLabel: `v${nbStyle[2]}`, generationNumber: parseInt(nbStyle[2], 10) };
  }
  const tokens = rest.split(" ");
  for (let i = tokens.length - 1; i > 0; i--) {
    if (/^(v\d{1,2}|\d{1,2})$/.test(tokens[i])) {
      const model = tokens.slice(0, i).join(" ").trim();
      if (model.length >= 2) {
        const label = tokens[i];
        return { model: titleCase(model), modelId: null, generationLabel: label, generationNumber: parseInt(label.replace(/^v/, ""), 10) };
      }
    }
  }
  return { model: rest ? titleCase(rest) : null, modelId: null, generationLabel: null, generationNumber: null };
}

function titleCase(s: string) {
  return s.replace(/\b([a-z])/g, (c) => c.toUpperCase());
}

export function parseProductTitle(title: string, brands: BrandRef[], knownModels: ModelRef[] = [], hints: { brand?: string } = {}): ParsedIdentity {
  const issues: string[] = [];
  const normalizedTitle = normalizeText(title);
  let gender: ParsedIdentity["gender"] = null;
  for (const [re, g] of GENDER_PATTERNS) if (re.test(title)) { gender = g; break; }

  const brand = (hints.brand && brands.find((b) => normalizeText(b.name) === normalizeText(hints.brand!) || b.slug === hints.brand)) || detectBrand(title, brands);
  if (!brand) issues.push("brand_not_recognised");

  const isNonRunning = NON_RUNNING.test(title) && !RUNNING_HINT.test(title.replace(NON_RUNNING, ""));
  const isRunningShoe = !isNonRunning;
  if (!isRunningShoe) issues.push("not_a_running_shoe");

  const { core, colourway } = stripNoise(title);
  const mg = extractModelGeneration(core, brand, knownModels);
  if (!mg.model) issues.push("model_not_identified");
  if (!mg.generationLabel) issues.push("generation_not_identified");

  let confidence = 0;
  if (brand) confidence += 0.35;
  if (mg.model) confidence += mg.modelId ? 0.35 : 0.2;
  if (mg.generationLabel) confidence += 0.2;
  if (isRunningShoe) confidence += 0.1;

  return {
    brandSlug: brand?.slug ?? null,
    model: mg.model,
    modelId: mg.modelId,
    generationLabel: mg.generationLabel,
    generationNumber: mg.generationNumber,
    gender,
    colourway,
    isRunningShoe,
    confidence: Math.min(1, Math.round(confidence * 1000) / 1000),
    normalizedTitle,
    issues,
  };
}

/** Canonical identity key used for duplicate prevention. */
export function identityKey(brandSlug: string | null, model: string | null, generationLabel: string | null): string {
  return [brandSlug ?? "?", normalizeText(model ?? "?").replace(/[^a-z0-9]/g, ""), (generationLabel ?? "").toLowerCase().replace(/^v/, "")].join("|");
}

/** Sørensen–Dice coefficient over character trigrams (mirrors pg_trgm behaviour closely). */
export function trigramSimilarity(a: string, b: string): number {
  const grams = (s: string) => {
    const t = `  ${normalizeText(s).replace(/[^a-z0-9 ]/g, " ")} `;
    const set = new Map<string, number>();
    for (let i = 0; i < t.length - 2; i++) {
      const g = t.slice(i, i + 3);
      set.set(g, (set.get(g) ?? 0) + 1);
    }
    return set;
  };
  const A = grams(a), B = grams(b);
  let inter = 0, total = 0;
  for (const [g, c] of A) { inter += Math.min(c, B.get(g) ?? 0); total += c; }
  for (const c of B.values()) total += c;
  return total === 0 ? 0 : (2 * inter) / total;
}

export interface ExistingGeneration {
  id: string;
  brandSlug: string;
  model: string;
  generationLabel: string | null;
  fullName: string;
}

export type DuplicateVerdict =
  | { kind: "exact"; generationId: string }
  | { kind: "probable"; generationId: string; similarity: number }
  | { kind: "same_model_new_generation"; previousGenerationId: string | null; modelName: string }
  | { kind: "new_model" };

/**
 * Decide whether a parsed identity is an existing generation, a new generation of a
 * known model, or an entirely new model.
 */
export function classifyAgainstCatalogue(p: ParsedIdentity, existing: ExistingGeneration[]): DuplicateVerdict {
  const key = identityKey(p.brandSlug, p.model, p.generationLabel);
  const exact = existing.find((e) => identityKey(e.brandSlug, e.model, e.generationLabel) === key);
  if (exact) return { kind: "exact", generationId: exact.id };

  const sameBrand = existing.filter((e) => e.brandSlug === p.brandSlug);
  const candidateName = `${p.model ?? ""} ${p.generationLabel ?? ""}`.trim();
  let best: { e: ExistingGeneration; s: number } | null = null;
  for (const e of sameBrand) {
    const s = trigramSimilarity(candidateName, `${e.model} ${e.generationLabel ?? ""}`);
    if (!best || s > best.s) best = { e, s };
  }
  const sameModel = sameBrand.filter((e) => identityKey(e.brandSlug, e.model, null).split("|")[1] === identityKey(p.brandSlug, p.model, null).split("|")[1]);
  if (sameModel.length && p.generationLabel) {
    const num = (l: string | null) => (l ? parseInt(l.replace(/^v/i, ""), 10) : NaN);
    const prev = sameModel
      .filter((e) => num(e.generationLabel) < num(p.generationLabel))
      .sort((a, b) => num(b.generationLabel) - num(a.generationLabel))[0];
    return { kind: "same_model_new_generation", previousGenerationId: prev?.id ?? null, modelName: sameModel[0].model };
  }
  if (best && best.s >= 0.82) return { kind: "probable", generationId: best.e.id, similarity: Math.round(best.s * 1000) / 1000 };
  return { kind: "new_model" };
}
