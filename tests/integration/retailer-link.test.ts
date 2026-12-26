import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { attachRetailerLink } from "@/lib/admin/attach-link";
import { cardsWhere } from "@/lib/catalog";

afterAll(() => prisma.$disconnect());

describe("attach retailer link + official image", () => {
  it("creates an active listing without a price and uses the image on cards", async () => {
    const admin = await prisma.user.findUniqueOrThrow({ where: { email: "admin@test.local" } });
    const gen = await prisma.shoeGeneration.findUniqueOrThrow({ where: { slug: "hoka-clifton-10" } });
    const amazon = await prisma.retailer.findUniqueOrThrow({ where: { slug: "amazon-in" } });
    const l = await attachRetailerLink(gen.id, { retailerId: amazon.id, affiliateUrl: "https://amzn.to/4testXY", productUrl: "https://www.amazon.in/dp/B0TESTCLF0", imageUrl: "https://m.media-amazon.com/images/I/71test._SL1500_.jpg" }, admin.id);
    expect(l).toMatchObject({ externalId: "B0TESTCLF0", status: "ACTIVE", verified: true, price: null, affiliateUrl: "https://amzn.to/4testXY" });
    const [card] = await cardsWhere({ id: gen.id });
    expect(card.imageUrl).toBe("https://m.media-amazon.com/images/I/71test._SL1500_.jpg");
    expect(card.imageCredit).toBe("Image: Amazon India");
    expect(card.price).toBeNull(); // never invents a price
    // idempotent: same product URL → same listing
    const again = await attachRetailerLink(gen.id, { retailerId: amazon.id, affiliateUrl: "https://amzn.to/4testXY", productUrl: "https://www.amazon.in/dp/B0TESTCLF0" }, admin.id);
    expect(again.id).toBe(l.id);
  });
  it("rejects foreign domains and non-retailer image hosts", async () => {
    const admin = await prisma.user.findUniqueOrThrow({ where: { email: "admin@test.local" } });
    const gen = await prisma.shoeGeneration.findUniqueOrThrow({ where: { slug: "hoka-clifton-10" } });
    const amazon = await prisma.retailer.findUniqueOrThrow({ where: { slug: "amazon-in" } });
    await expect(attachRetailerLink(gen.id, { retailerId: amazon.id, affiliateUrl: "https://evil.example.com/x" }, admin.id)).rejects.toThrow(/domain_not_allowed/);
    await expect(attachRetailerLink(gen.id, { retailerId: amazon.id, affiliateUrl: "https://amzn.to/abc", imageUrl: "https://img.example.com/shoe.jpg" }, admin.id)).rejects.toThrow(/image CDN/);
  });
});
