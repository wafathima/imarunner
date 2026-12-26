/** Specification diffing and conflict detection. */

export const SPEC_FIELDS = [
  "weightGrams", "weightReference", "heelStackMm", "forefootStackMm", "dropMm", "midsoleMaterial", "midsoleTechnology",
  "outsoleMaterial", "upperMaterial", "cushioning", "stability", "pronationGuidance", "widthOptions", "waterproof",
  "rockPlate", "plateType", "removableInsole", "flexibility", "surfaces", "usages", "availableSizes",
] as const;
export type SpecField = (typeof SPEC_FIELDS)[number];
export type SpecRecord = Partial<Record<SpecField, unknown>>;

/** Fields whose change is "major" (identity/performance-affecting). */
export const MAJOR_SPEC_FIELDS: SpecField[] = ["weightGrams", "heelStackMm", "forefootStackMm", "dropMm", "midsoleMaterial", "midsoleTechnology", "plateType", "stability", "cushioning"];

function norm(v: unknown): unknown {
  if (v === null || v === undefined || v === "") return null;
  if (Array.isArray(v)) return [...v].map(String).sort();
  if (typeof v === "object" && v && "toNumber" in (v as object)) return Number(String(v));
  if (typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v.trim())) return Number(v);
  return v;
}

export interface SpecChange {
  field: SpecField;
  previous: unknown;
  next: unknown;
  major: boolean;
  /** true when previous value existed and the new source disagrees */
  conflict: boolean;
}

/**
 * Compare a proposed spec with the current one. Missing proposed values are never treated
 * as deletions — we never blank verified data because a source omitted a field.
 */
export function diffSpecs(current: SpecRecord | null, proposed: SpecRecord): SpecChange[] {
  const changes: SpecChange[] = [];
  for (const f of SPEC_FIELDS) {
    if (!(f in proposed)) continue;
    const next = norm(proposed[f]);
    if (next === null || (Array.isArray(next) && next.length === 0)) continue;
    const prev = norm(current?.[f]);
    if (JSON.stringify(prev) === JSON.stringify(next)) continue;
    // tolerate tiny numeric noise (e.g. 9.9 vs 10 mm drop, ±3 g weight)
    if (typeof prev === "number" && typeof next === "number") {
      const tol = f === "weightGrams" ? 3 : 0.5;
      if (Math.abs(prev - next) <= tol) continue;
    }
    const prevEmpty = prev === null || (Array.isArray(prev) && prev.length === 0);
    changes.push({ field: f, previous: prev, next, major: MAJOR_SPEC_FIELDS.includes(f), conflict: !prevEmpty });
  }
  return changes;
}

/** Detect disagreement between multiple sources about the same field. */
export function findSourceConflicts(values: Array<{ source: string; value: unknown }>): { conflict: boolean; distinct: unknown[] } {
  const distinct: unknown[] = [];
  for (const v of values) {
    const n = norm(v.value);
    if (n === null) continue;
    if (!distinct.some((d) => JSON.stringify(d) === JSON.stringify(n))) distinct.push(n);
  }
  return { conflict: distinct.length > 1, distinct };
}
