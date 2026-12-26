import { describe, expect, it } from "vitest";
import { validatePrice, validateProductName, validateUrl } from "@/lib/validation/commerce";
import { diffSpecs, findSourceConflicts } from "@/lib/validation/specs";

describe("price validation", () => {
  it("accepts a valid INR price and computes discount", () => {
    const v = validatePrice({ price: 8999, mrp: 11999, currency: "inr" });
    expect(v.valid).toBe(true);
    expect(v.currency).toBe("INR");
    expect(v.discountPct).toBe(25);
  });
  it.each([
    [{ price: 0, currency: "INR" }, "price_not_positive"],
    [{ price: -5, currency: "INR" }, "price_not_positive"],
    [{ price: 120, currency: "USD" }, "currency_not_allowed:USD"],
    [{ price: 5000, currency: "" }, "currency_missing"],
    [{ price: 18000, mrp: 12000, currency: "INR" }, "price_exceeds_mrp"],
    [{ price: 99, currency: "INR" }, "price_below_floor"],
    [{ price: 500000, currency: "INR" }, "price_above_ceiling"],
    [{ price: null, currency: "INR" }, "price_missing"],
    [{ price: Number.NaN, currency: "INR" }, "price_missing"],
  ])("rejects invalid price %j", (input, issue) => {
    const v = validatePrice(input as never);
    expect(v.valid).toBe(false);
    expect(v.issues).toContain(issue);
    expect(v.price).toBeNull();
  });
  it("flags suspicious drops and rises against the previous verified price", () => {
    expect(validatePrice({ price: 2999, currency: "INR" }, 14999).needsReview).toBe(true);
    expect(validatePrice({ price: 40000, currency: "INR" }, 12000).needsReview).toBe(true);
    expect(validatePrice({ price: 12999, currency: "INR" }, 14999).needsReview).toBe(false);
  });
});

describe("URL validation", () => {
  it("requires https and an allowed domain", () => {
    expect(validateUrl("https://www.amazon.in/dp/B0X", ["amazon.in"]).valid).toBe(true);
    expect(validateUrl("https://amzn.to/abc", ["amazon.in", "amzn.to"]).valid).toBe(true);
    expect(validateUrl("http://www.amazon.in/dp/B0X", ["amazon.in"]).issues).toContain("url_not_https");
    expect(validateUrl("https://amazon.in.evil.com/x", ["amazon.in"]).issues[0]).toMatch(/domain_not_allowed/);
    expect(validateUrl("https://user:pw@amazon.in/x", ["amazon.in"]).issues).toContain("url_has_credentials");
    expect(validateUrl("not a url").issues).toContain("url_malformed");
    expect(validateUrl(null).issues).toContain("url_missing");
  });
  it("strips fragments", () => { expect(validateUrl("https://myntra.com/p#reviews", ["myntra.com"]).normalized).toBe("https://myntra.com/p"); });
});

describe("product names", () => {
  it("rejects markup, urls and empties", () => {
    expect(validateProductName("")).toContain("name_missing");
    expect(validateProductName("<script>x</script> shoe")).toContain("name_contains_markup");
    expect(validateProductName("Buy at https://x.y")).toContain("name_contains_url");
    expect(validateProductName("Nike Pegasus 41")).toEqual([]);
  });
});

describe("spec diffs", () => {
  it("never treats a missing proposed field as deletion and tolerates noise", () => {
    const changes = diffSpecs({ weightGrams: 280, dropMm: 10, midsoleTechnology: "ReactX" }, { weightGrams: 282, dropMm: "10.0", heelStackMm: 37 });
    expect(changes.map((c) => c.field)).toEqual(["heelStackMm"]);
    expect(changes[0].conflict).toBe(false);
  });
  it("flags conflicts on populated fields and major fields", () => {
    const [c] = diffSpecs({ dropMm: 10 }, { dropMm: 8 });
    expect(c).toMatchObject({ field: "dropMm", previous: 10, next: 8, conflict: true, major: true });
  });
  it("compares arrays order-insensitively", () => {
    expect(diffSpecs({ surfaces: ["ROAD", "TREADMILL"] }, { surfaces: ["TREADMILL", "ROAD"] })).toEqual([]);
  });
  it("detects cross-source conflicts", () => {
    expect(findSourceConflicts([{ source: "a", value: 289 }, { source: "b", value: 289 }]).conflict).toBe(false);
    expect(findSourceConflicts([{ source: "a", value: 289 }, { source: "b", value: 295 }]).conflict).toBe(true);
  });
});
