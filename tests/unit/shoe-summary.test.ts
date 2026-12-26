import { describe, expect, it } from "vitest";
import { shoeFaq, shoeMetaDescription, shoeSummary, type SummaryInput } from "@/lib/shoe-summary";

const base: SummaryInput = {
  fullName: "Test Runner 2", name: "Runner 2", releaseYear: 2024,
  model: { name: "Runner", brand: { name: "Test" } },
  categories: [{ category: { name: "Daily trainers", slug: "daily-trainers" } }],
  specification: { weightGrams: 250, dropMm: "8", heelStackMm: "36", forefootStackMm: "28", cushioning: "HIGH", stability: "NEUTRAL", plateType: "CARBON", surfaces: ["ROAD"] },
  previousGeneration: { slug: "test-runner-1", fullName: "Test Runner 1" }, nextGeneration: null,
  reviewCount: 0, avgRating: null, lowestPrice: null, listings: [],
};
const bare: SummaryInput = { ...base, releaseYear: null, categories: [], specification: null, previousGeneration: null };

describe("shoe summary", () => {
  it("uses only the shoe's own facts", () => {
    const s = shoeSummary(base);
    expect(s).toContain("2024 neutral road running shoe from Test");
    expect(s).toContain("36 mm heel and 28 mm forefoot stack");
    expect(s).toContain("carbon-fibre plate");
    expect(s).toContain("follows the Test Runner 1");
    expect(s).not.toMatch(/rate it|₹/);
  });
  it("leaves out anything unknown instead of guessing", () => {
    const s = shoeSummary(bare);
    expect(s).toBe("The Test Runner 2 is a running shoe from Test.");
    const faq = shoeFaq(bare);
    expect(faq.map((f) => f.q)).toEqual(["What is the price of the Test Runner 2 in India?"]);
    expect(faq[0].a).toMatch(/haven't verified a current price/);
  });
  it("mentions ratings and prices only when they exist", () => {
    const g = { ...base, reviewCount: 3, avgRating: "4.333", listings: [{ price: "9999", retailer: { name: "Shop B" } }, { price: "8499", retailer: { name: "Shop A" } }] };
    expect(shoeSummary(g)).toContain("4.3 out of 5 from 3 reviews");
    expect(shoeFaq(g).find((f) => f.q.includes("price"))!.a).toContain("₹8,499 at Shop A");
  });
  it("writes distinct meta descriptions per shoe", () => {
    expect(shoeMetaDescription(base)).not.toBe(shoeMetaDescription({ ...base, fullName: "Other 1", specification: { ...base.specification!, weightGrams: 300 } }));
  });
});
