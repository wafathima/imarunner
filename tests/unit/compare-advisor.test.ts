import { describe, expect, it } from "vitest";
import { buildComparison, suitability, type CompareShoe } from "@/lib/compare";
import { advisorAnswersSchema, recommend, type AdvisorCandidate } from "@/lib/advisor";

const shoe = (id: string, over: Omit<Partial<CompareShoe>, "spec"> & { spec?: Partial<NonNullable<CompareShoe["spec"]>> | null } = {}): CompareShoe => ({
  id, slug: id, fullName: `Shoe ${id}`, brand: "Brand", generationLabel: "1", releaseYear: 2024, price: null, avgRating: null, reviewCount: 0,
  ...over,
  spec: over.spec === null ? null : { weightGrams: null, heelStackMm: null, forefootStackMm: null, dropMm: null, cushioning: null, stability: null, upperMaterial: null, midsoleMaterial: null, midsoleTechnology: null, outsoleMaterial: null, widthOptions: [], surfaces: ["ROAD"], usages: ["DAILY"], plateType: "NONE", waterproof: null, ...(over.spec ?? {}) },
});

describe("comparison engine", () => {
  it("requires 2–4 shoes", () => {
    expect(() => buildComparison([shoe("a")])).toThrow();
    expect(() => buildComparison(["a", "b", "c", "d", "e"].map((x) => shoe(x)))).toThrow();
  });
  it("highlights differences, lightest and price deltas", () => {
    const r = buildComparison([shoe("a", { price: 10000, spec: { weightGrams: 280 } }), shoe("b", { price: 12000, spec: { weightGrams: 240, plateType: "CARBON", usages: ["RACE"] } })]);
    const w = r.rows.find((x) => x.key === "weight")!;
    expect(w.differs).toBe(true);
    expect(w.highlight).toEqual([1]);
    expect(r.deltas[0]).toMatchObject({ weightDiffG: -40, priceDiff: 2000 });
    expect(r.bestValue?.index).toBe(0);
    expect(r.summary.at(-1)).toMatch(/no single winner/i);
    expect(r.pros[1]).toContain("Carbon plate for propulsion");
  });
  it("omits best-value when any price is unverified", () => {
    expect(buildComparison([shoe("a", { price: 9000 }), shoe("b")]).bestValue).toBeNull();
  });
  it("suitability comes from intended usage, with unknown when no data", () => {
    expect(suitability(shoe("a", { spec: { usages: ["RACE"] } }), "race")).toBe("designed");
    expect(suitability(shoe("a", { spec: { surfaces: ["TRAIL"], usages: ["TRAIL"] } }), "trail")).toBe("designed");
    expect(suitability(shoe("a", { spec: { usages: ["DAILY"], plateType: "CARBON" } }), "beginner")).toBe("not_designed");
    expect(suitability(shoe("a", { spec: null }), "daily")).toBe("unknown");
  });
});

const cand = (id: string, over: Omit<Partial<AdvisorCandidate>, "spec"> & { spec?: Partial<NonNullable<AdvisorCandidate["spec"]>> | null } = {}): AdvisorCandidate => ({
  id, slug: id, fullName: id, brandSlug: "nike", brandName: "Nike", imageUrl: null, price: null, sizesInStock: [], retailerCount: 0, ...over,
  spec: over.spec === null ? null : { weightGrams: null, dropMm: null, heelStackMm: null, cushioning: "BALANCED", stability: "NEUTRAL", widthOptions: ["STANDARD"], surfaces: ["ROAD"], usages: ["DAILY"], plateType: "NONE", ...(over.spec ?? {}) },
});
const base = advisorAnswersSchema.parse({ experience: "beginner", weeklyKm: 15, usualDistance: "5k", goal: "fitness", surface: "road", budgetMax: 8000, cushioning: "soft", lightweight: "no_preference", preferredBrand: null, shoeSize: null, wideFit: "no", support: "no_preference" });

describe("AI advisor ranking", () => {
  it("returns at most five results from the candidate list only", () => {
    const cands = Array.from({ length: 12 }, (_, i) => cand(`s${i}`));
    const r = recommend(base, cands);
    expect(r).toHaveLength(5);
    r.forEach((x) => expect(cands.map((c) => c.id)).toContain(x.candidate.id));
  });
  it("excludes shoes clearly over budget and trail shoes for road runners", () => {
    const r = recommend(base, [cand("pricey", { price: 20000 }), cand("trail", { spec: { surfaces: ["TRAIL"], usages: ["TRAIL"] } }), cand("ok", { price: 7000 })]);
    expect(r.map((x) => x.candidate.id)).toEqual(["ok"]);
  });
  it("prefers matching cushioning and beginner-friendly shoes; penalises racers for beginners", () => {
    const r = recommend(base, [cand("racer", { price: 7000, spec: { usages: ["RACE"], plateType: "CARBON", cushioning: "HIGH" } }), cand("plush", { price: 7000, spec: { usages: ["DAILY", "BEGINNER"], cushioning: "MAX" } })]);
    expect(r[0].candidate.id).toBe("plush");
    expect(r.find((x) => x.candidate.id === "racer")!.limitations.join(" ")).toMatch(/race-focused/);
  });
  it("wide-fit requirement drives ranking and is explained", () => {
    const r = recommend({ ...base, wideFit: "yes" }, [cand("std", { price: 6000 }), cand("wide", { price: 6000, spec: { widthOptions: ["STANDARD", "WIDE"] } })]);
    expect(r[0].candidate.id).toBe("wide");
    expect(r[1].limitations).toContain("No wide-fit option recorded");
  });
  it("states when price or size can't be verified rather than guessing", () => {
    const [x] = recommend({ ...base, shoeSize: "UK 9" }, [cand("a")]);
    expect(x.limitations).toContain("No verified current price yet — budget fit can't be confirmed");
    expect(x.limitations).toContain("Size availability not reported by retailers");
  });
  it("is deterministic and ignores sponsorship (no such input exists)", () => {
    const cands = [cand("a", { price: 5000 }), cand("b", { price: 5000 })];
    expect(recommend(base, cands).map((x) => x.candidate.id)).toEqual(recommend(base, [...cands].reverse()).map((x) => x.candidate.id));
  });
  it("validates questionnaire input", () => {
    expect(() => advisorAnswersSchema.parse({ ...base, budgetMax: -1 })).toThrow();
    expect(() => advisorAnswersSchema.parse({ ...base, surface: "moon" })).toThrow();
  });
});
