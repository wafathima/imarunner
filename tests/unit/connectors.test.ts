import { describe, expect, it } from "vitest";
import { mapFeedRow, parseCsv, parseMoney } from "@/lib/connectors/feed";
import { parseFeedXml } from "@/lib/connectors/rss";
import { mapPaapiItem, signPaapi } from "@/lib/connectors/amazon";
import { mapFlipkart } from "@/lib/connectors/flipkart";
import { integrationStatus } from "@/lib/connectors";
import type { DataSource } from "@prisma/client";

describe("feed parsing", () => {
  it("parses quoted CSV", () => {
    const rows = parseCsv('id,title,price\n1,"Nike Pegasus 41, Men",9999\r\n2,"He said ""fast""",8999\n');
    expect(rows).toEqual([{ id: "1", title: "Nike Pegasus 41, Men", price: "9999" }, { id: "2", title: 'He said "fast"', price: "8999" }]);
  });
  it("parses money strings", () => {
    expect(parseMoney("12,999.00 INR")).toEqual({ amount: 12999, currency: "INR" });
    expect(parseMoney("₹ 8,499")).toEqual({ amount: 8499, currency: "INR" });
    expect(parseMoney("", "INR")).toEqual({ amount: null, currency: "INR" });
  });
  it("maps Google-Merchant style rows; sale_price wins, price is MRP", () => {
    const i = mapFeedRow({ id: "x", title: "Shoe", link: "https://myntra.com/x", price: "11999 INR", sale_price: "8999 INR", availability: "out of stock", size: "UK 8|UK 9" }, {})!;
    expect(i).toMatchObject({ price: 8999, mrp: 11999, currency: "INR", inStock: false, sizes: ["UK 8", "UK 9"] });
  });
  it("does not invent prices or specs that are absent", () => {
    const i = mapFeedRow({ id: "x", title: "Shoe" }, {})!;
    expect(i.price).toBeNull();
    expect(i.specs).toBeUndefined();
    expect(mapFeedRow({ title: "no id" }, {})).toBeNull();
  });
});

describe("RSS parsing", () => {
  it("reads RSS and Atom", () => {
    const rss = `<rss><channel><item><title><![CDATA[Brand unveils Road Runner 5]]></title><link>https://brand.com/news/1</link><description>&lt;p&gt;New running shoe&lt;/p&gt;</description><pubDate>Mon, 01 Sep 2026</pubDate></item></channel></rss>`;
    const atom = `<feed><entry><title>Trail shoe launch</title><link href="https://b.com/2"/><summary>x</summary><id>tag:2</id></entry></feed>`;
    expect(parseFeedXml(rss)[0]).toMatchObject({ title: "Brand unveils Road Runner 5", link: "https://brand.com/news/1", description: "New running shoe" });
    expect(parseFeedXml(atom)[0]).toMatchObject({ title: "Trail shoe launch", link: "https://b.com/2", guid: "tag:2" });
  });
});

describe("retailer API mappers", () => {
  it("maps PA-API items", () => {
    const i = mapPaapiItem({ ASIN: "B0TEST", DetailPageURL: "https://www.amazon.in/dp/B0TEST?tag=rs-21", ItemInfo: { Title: { DisplayValue: "Nike Pegasus 41" }, ByLineInfo: { Brand: { DisplayValue: "Nike" } } }, Offers: { Listings: [{ Price: { Amount: 9999, Currency: "INR" }, SavingBasis: { Amount: 11895 }, Availability: { Type: "Now" } }] } });
    expect(i).toMatchObject({ externalId: "B0TEST", url: "https://www.amazon.in/dp/B0TEST", affiliateUrl: "https://www.amazon.in/dp/B0TEST?tag=rs-21", price: 9999, mrp: 11895, inStock: true });
  });
  it("produces a deterministic SigV4 signature", () => {
    const a = signPaapi("SearchItems", "{}", "webservices.amazon.in", "eu-west-1", "AKID", "SECRET", new Date("2026-01-01T00:00:00Z"));
    const b = signPaapi("SearchItems", "{}", "webservices.amazon.in", "eu-west-1", "AKID", "SECRET", new Date("2026-01-01T00:00:00Z"));
    expect(a.headers.Authorization).toBe(b.headers.Authorization);
    expect(a.headers.Authorization).toMatch(/^AWS4-HMAC-SHA256 Credential=AKID\/20260101\/eu-west-1\/ProductAdvertisingAPI\/aws4_request, SignedHeaders=content-encoding;content-type;host;x-amz-date;x-amz-target, Signature=[0-9a-f]{64}$/);
  });
  it("maps Flipkart products", () => {
    const i = mapFlipkart({ productBaseInfoV1: { productId: "SHO1", title: "ASICS Gel-Nimbus 26", productUrl: "https://dl.flipkart.com/x?affid=1", maximumRetailPrice: { amount: 16999, currency: "INR" }, flipkartSpecialPrice: { amount: 13999, currency: "INR" }, inStock: true } })!;
    expect(i).toMatchObject({ externalId: "SHO1", price: 13999, mrp: 16999, inStock: true });
  });
});

describe("integration status is never faked", () => {
  const src = (over: Partial<DataSource>): DataSource => ({ id: "1", key: "k", name: "n", type: "AFFILIATE_FEED", connector: "PRODUCT_FEED", endpoint: null, authMethod: "none", credentialEnvKeys: [], config: {}, brandId: null, retailerId: null, enabled: true, rateLimitPerMinute: 30, isApproved: true, lastSuccessAt: null, lastAttemptAt: null, lastError: null, lastErrorAt: null, createdAt: new Date(), updatedAt: new Date(), ...over });
  it("missing credentials → Not Connected", () => { delete process.env.AMAZON_PAAPI_ACCESS_KEY; expect(integrationStatus(src({ connector: "AMAZON_PAAPI" })).state).toBe("NOT_CONNECTED"); });
  it("missing config → Not Connected", () => expect(integrationStatus(src({})).state).toBe("NOT_CONNECTED"));
  it("configured but never synced → Configured (not Connected)", () => expect(integrationStatus(src({ config: { url: "https://x" } })).state).toBe("CONFIGURED"));
  it("terms not approved → pending", () => expect(integrationStatus(src({ config: { url: "https://x" }, isApproved: false })).state).toBe("PENDING_CONFIGURATION"));
  it("last error newer than success → Error", () => expect(integrationStatus(src({ config: { url: "https://x" }, lastSuccessAt: new Date(1), lastErrorAt: new Date(2) })).state).toBe("ERROR"));
  it("successful sync → Connected", () => expect(integrationStatus(src({ config: { url: "https://x" }, lastSuccessAt: new Date() })).state).toBe("CONNECTED"));
  it("disabled wins", () => expect(integrationStatus(src({ enabled: false, config: { url: "https://x" } })).state).toBe("DISABLED"));
});
