import { describe, expect, it } from "vitest";
import { externalIdFromUrl, imageHostAllowed } from "@/lib/admin/retailer-links";
import { affiliateSearchUrl, brandStoreUrl } from "@/lib/affiliate";

describe("retailer product links", () => {
  it("extracts ASINs and Flipkart pids", () => {
    expect(externalIdFromUrl("https://www.amazon.in/ASICS-Novablast-5/dp/b0dxyz1234?th=1")).toBe("B0DXYZ1234");
    expect(externalIdFromUrl("https://www.amazon.in/gp/product/B0ABCDEFGH")).toBe("B0ABCDEFGH");
    expect(externalIdFromUrl("https://www.flipkart.com/x/p/itm1?pid=SHOGZ9ABC")).toBe("SHOGZ9ABC");
    expect(externalIdFromUrl("https://amzn.to/3abc")).toBeNull();
  });
  it("accepts only official retailer image CDNs over https", () => {
    expect(imageHostAllowed("https://m.media-amazon.com/images/I/71abc._SL1500_.jpg")).toBe(true);
    expect(imageHostAllowed("https://rukminim2.flixcart.com/image/832/832/x.jpeg")).toBe(true);
    expect(imageHostAllowed("http://m.media-amazon.com/images/I/x.jpg")).toBe(false);
    expect(imageHostAllowed("https://random-cdn.example.com/shoe.jpg")).toBe(false);
    expect(imageHostAllowed("https://m.media-amazon.com.evil.io/x.jpg")).toBe(false);
  });
  it("adds affiliate attribution only when configured", () => {
    delete process.env.AMAZON_ASSOCIATE_TAG;
    expect(affiliateSearchUrl("amazon-in", "Nike Pegasus 41")).not.toMatch(/tag=/);
    process.env.AMAZON_ASSOCIATE_TAG = "runspec-21";
    expect(affiliateSearchUrl("amazon-in", "Nike Pegasus 41")).toMatch(/&tag=runspec-21$/);
    process.env.AFFILIATE_WRAP_BRAND_ADIDAS = "https://net.example/?u={url}";
    expect(brandStoreUrl("adidas", "https://www.adidas.co.in/", "Adizero Evo SL")).toBe("https://net.example/?u=" + encodeURIComponent("https://www.adidas.co.in/search?q=Adizero%20Evo%20SL"));
    expect(brandStoreUrl("hoka", "https://www.hoka.com/", "Clifton 10")).toBe("https://www.hoka.com/");
    delete process.env.AMAZON_ASSOCIATE_TAG; delete process.env.AFFILIATE_WRAP_BRAND_ADIDAS;
  });
});
