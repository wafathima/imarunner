import { describe, expect, it } from "vitest";
import { MAX_SHOE_PHOTOS, angleAlt, angleOf, moveTo, photoAlt, slotLabel, validateOrder } from "@/lib/shoe-photos";

describe("shoe photo helpers", () => {
  it("has four named slots", () => {
    expect(MAX_SHOE_PHOTOS).toBe(4);
    expect([0, 1, 2, 3].map(slotLabel)).toEqual(["Side view", "Other side", "Top view", "Outsole"]);
    expect(photoAlt("Nike Pegasus 41", 3)).toBe("Nike Pegasus 41 — outsole");
  });
  it("moves a photo to the front and between slots", () => {
    expect(moveTo(["a", "b", "c", "d"], "c", 0)).toEqual(["c", "a", "b", "d"]);
    expect(moveTo(["a", "b", "c"], "a", 2)).toEqual(["b", "c", "a"]);
    expect(moveTo(["a", "b"], "a", 99)).toEqual(["b", "a"]);
    expect(moveTo(["a", "b"], "zz", 0)).toEqual(["a", "b"]);
  });
  it("accepts only a complete order with no duplicates", () => {
    expect(validateOrder(["a", "b"], ["b", "a"])).toEqual(["b", "a"]);
    expect(() => validateOrder(["a", "b"], ["a", "a"])).toThrow(/once/);
    expect(() => validateOrder(["a", "b"], ["a"])).toThrow(/every photo/);
    expect(() => validateOrder(["a", "b"], ["a", "x"])).toThrow(/every photo/);
  });
  it("reads the angle back from alt text, and ignores custom alt text", () => {
    expect(angleOf(angleAlt("ASICS Novablast 5", "On foot"))).toBe("On foot");
    expect(angleOf("Nike Pegasus 41 — outsole")).toBe("Outsole");
    expect(angleOf("Runner lacing up a Pegasus")).toBeNull();
  });
});

import { matchPhotoFile } from "@/lib/photo-filenames";
describe("bulk photo file names", () => {
  const slugs = new Set(["nike-pegasus-41", "asics-gel-kayano-31", "hoka-clifton-10"]);
  it("matches slug-number and plain slug names, case and spaces tolerant", () => {
    expect(matchPhotoFile("nike-pegasus-41-2.jpg", slugs)).toEqual({ slug: "nike-pegasus-41", order: 2 });
    expect(matchPhotoFile("Nike Pegasus 41 3.JPEG", slugs)).toEqual({ slug: "nike-pegasus-41", order: 3 });
    expect(matchPhotoFile("asics_gel_kayano_31.webp", slugs)).toEqual({ slug: "asics-gel-kayano-31", order: 0 });
    // a slug ending in a number is not mistaken for a photo number
    expect(matchPhotoFile("hoka-clifton-10.png", slugs)).toEqual({ slug: "hoka-clifton-10", order: 0 });
    expect(matchPhotoFile("hoka-clifton-10-1.png", slugs)).toEqual({ slug: "hoka-clifton-10", order: 1 });
  });
  it("rejects unknown shoes and non-images", () => {
    expect(matchPhotoFile("adidas-unknown-1.jpg", slugs)).toBeNull();
    expect(matchPhotoFile("nike-pegasus-41.gif", slugs)).toBeNull();
  });
});
