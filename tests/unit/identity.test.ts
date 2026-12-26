import { describe, expect, it } from "vitest";
import { classifyAgainstCatalogue, detectBrand, identityKey, parseProductTitle, trigramSimilarity, type BrandRef, type ExistingGeneration, type ModelRef } from "@/lib/validation/identity";

const brands: BrandRef[] = [
  { slug: "nike", name: "Nike" }, { slug: "asics", name: "ASICS" }, { slug: "new-balance", name: "New Balance" }, { slug: "hoka", name: "HOKA" },
  { slug: "on", name: "On" }, { slug: "adidas", name: "Adidas" }, { slug: "decathlon-kalenji", name: "Decathlon / Kalenji" }, { slug: "361-degrees", name: "361 Degrees" },
];
const models: ModelRef[] = [
  { id: "m1", brandSlug: "nike", name: "Pegasus" }, { id: "m2", brandSlug: "nike", name: "Pegasus Trail" }, { id: "m3", brandSlug: "asics", name: "Gel-Nimbus" },
  { id: "m4", brandSlug: "new-balance", name: "Fresh Foam X 1080" }, { id: "m5", brandSlug: "adidas", name: "Adizero Adios Pro" },
];
const gens: ExistingGeneration[] = [
  { id: "g40", brandSlug: "nike", model: "Pegasus", generationLabel: "40", fullName: "Nike Pegasus 40" },
  { id: "g41", brandSlug: "nike", model: "Pegasus", generationLabel: "41", fullName: "Nike Pegasus 41" },
  { id: "gn26", brandSlug: "asics", model: "Gel-Nimbus", generationLabel: "26", fullName: "ASICS Gel-Nimbus 26" },
  { id: "nb14", brandSlug: "new-balance", model: "Fresh Foam X 1080", generationLabel: "v14", fullName: "New Balance Fresh Foam X 1080 v14" },
];

describe("brand detection", () => {
  it("finds brands and aliases", () => {
    expect(detectBrand("NIKE Men's Pegasus 41", brands)?.slug).toBe("nike");
    expect(detectBrand("Kiprun KS900 by Decathlon", brands)?.slug).toBe("decathlon-kalenji");
    expect(detectBrand("Hoka One One Clifton 9", brands)?.slug).toBe("hoka");
    expect(detectBrand("On Cloudmonster 2 Men", brands)?.slug).toBe("on");
    expect(detectBrand("Running shoes for men", brands)).toBeNull();
  });
  it("does not treat the word 'on' inside a title as the On brand", () => {
    expect(detectBrand("Slip on running shoes", brands)).toBeNull();
  });
});

describe("generation parsing", () => {
  const cases: Array<[string, string | null, string | null]> = [
    ["Nike Men's Pegasus 41 Road Running Shoes - Black/White (FD2722-002) UK 9", "Pegasus", "41"],
    ["ASICS Gel-Nimbus 26 Running Shoes", "Gel-Nimbus", "26"],
    ["New Balance Fresh Foam X 1080v14 Running Shoe", "Fresh Foam X 1080", "v14"],
    ["Adidas Adizero Adios Pro 3 Men's Running Shoes", "Adizero Adios Pro", "3"],
    ["Nike Pegasus Trail 5 GORE-TEX", "Pegasus Trail", "5"],
  ];
  it.each(cases)("%s", (title, model, gen) => {
    const p = parseProductTitle(title, brands, models);
    expect(p.model).toBe(model);
    expect(p.generationLabel).toBe(gen);
  });
  it("extracts colourway, gender and ignores sizes / style codes", () => {
    const p = parseProductTitle("Nike Women's Pegasus 41 Running Shoes - Volt/Black", brands, models);
    expect(p.gender).toBe("WOMEN");
    expect(p.colourway).toBe("Volt/Black");
    expect(p.generationLabel).toBe("41");
  });
  it("does not mistake a UK size for a generation", () => {
    const p = parseProductTitle("Nike Pegasus Running Shoes UK 9", brands, models);
    expect(p.generationLabel).toBeNull();
    expect(p.issues).toContain("generation_not_identified");
  });
  it("handles unknown models heuristically", () => {
    const p = parseProductTitle("HOKA Skyward X 2 Running Shoes", brands, models);
    expect(p.brandSlug).toBe("hoka");
    expect(p.model).toBe("Skyward X");
    expect(p.generationLabel).toBe("2");
  });
  it("flags non-running footwear", () => {
    expect(parseProductTitle("Nike Victori One Slide Sandals", brands, models).isRunningShoe).toBe(false);
    expect(parseProductTitle("ASICS Gel-Resolution 9 Tennis Shoes", brands, models).isRunningShoe).toBe(false);
    expect(parseProductTitle("ASICS Gel-Nimbus 26 Running Shoes", brands, models).isRunningShoe).toBe(true);
  });
  it("scores confidence higher for known models", () => {
    const known = parseProductTitle("Nike Pegasus 41", brands, models).confidence;
    const unknown = parseProductTitle("Nike Zoomrunner 3", brands, models).confidence;
    expect(known).toBeGreaterThan(unknown);
  });
});

describe("duplicate detection & generation matching", () => {
  it("builds stable identity keys", () => {
    expect(identityKey("nike", "Pegasus", "41")).toBe(identityKey("nike", "pegasus", "41"));
    expect(identityKey("new-balance", "Fresh Foam X 1080", "v14")).toBe(identityKey("new-balance", "Fresh Foam X 1080", "14"));
  });
  it("exact duplicate", () => {
    const p = parseProductTitle("NIKE Pegasus 41 Men's Running Shoe", brands, models);
    expect(classifyAgainstCatalogue(p, gens)).toEqual({ kind: "exact", generationId: "g41" });
  });
  it("new generation of a known model links to the previous generation", () => {
    const p = parseProductTitle("Nike Pegasus 42", brands, models);
    expect(classifyAgainstCatalogue(p, gens)).toEqual({ kind: "same_model_new_generation", previousGenerationId: "g41", modelName: "Pegasus" });
  });
  it("incorrect/older generation is not merged into a newer one", () => {
    const p = parseProductTitle("ASICS Gel-Nimbus 25", brands, models);
    const v = classifyAgainstCatalogue(p, gens);
    expect(v.kind).toBe("same_model_new_generation");
    if (v.kind === "same_model_new_generation") expect(v.previousGenerationId).toBeNull();
  });
  it("trigram similarity is high for typos and low for different shoes", () => {
    expect(trigramSimilarity("pegasis 41", "pegasus 41")).toBeGreaterThan(0.5);
    expect(trigramSimilarity("pegasus 41", "gel-nimbus 26")).toBeLessThan(0.2);
  });
});
