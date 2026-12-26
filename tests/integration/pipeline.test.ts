import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { runJob } from "@/lib/jobs/runner";
import { applyQueueItem } from "@/lib/ingestion/approvals";
import { configureFeed, feedServer } from "../helpers";
import { shoesMissingImages } from "@/lib/jobs/runner";
import { cardsWhere } from "@/lib/catalog";

let srv: Awaited<ReturnType<typeof feedServer>>;
let prices = { peg: 9999, nimbus: 14999 };
let pegImage = "https://assets.myntassets.com/images/peg41-a.jpg";
const feed = () => JSON.stringify({ products: [
  { id: "MYN-PEG41-1", title: "Nike Men's Pegasus 41 Road Running Shoes - Black/White", brand: "Nike", link: "https://www.myntra.com/sports-shoes/nike/pegasus-41/1", sale_price: `${prices.peg} INR`, price: "11895 INR", availability: "in stock", size: "UK 8|UK 9|UK 10", image_link: pegImage },
  { id: "MYN-NIM26-1", title: "ASICS Gel-Nimbus 26 Running Shoes", brand: "ASICS", link: "https://www.myntra.com/sports-shoes/asics/nimbus-26/2", sale_price: `${prices.nimbus} INR`, price: "16999 INR", availability: "in stock", image_link: "https://evil.example.com/nimbus.jpg" },
  { id: "MYN-PEG42-1", title: "Nike Pegasus 42 Running Shoes", brand: "Nike", link: "https://www.myntra.com/sports-shoes/nike/pegasus-42/3", sale_price: "12995 INR", price: "12995 INR", availability: "in stock" },
  { id: "MYN-NEWMODEL", title: "HOKA Cielo Road 3 Running Shoes", brand: "HOKA", link: "https://www.myntra.com/sports-shoes/hoka/cielo-road-3/4", sale_price: "21999 INR", availability: "in stock" },
  { id: "MYN-BADPRICE", title: "Brooks Ghost 16 Running Shoes", brand: "Brooks", link: "https://www.myntra.com/x/5", sale_price: "18000 INR", price: "12000 INR", availability: "in stock" },
  { id: "MYN-BADURL", title: "Saucony Ride 17 Running Shoes", brand: "Saucony", link: "https://evil.example.com/ride-17", sale_price: "9999 INR", availability: "in stock" },
  { id: "MYN-USD", title: "Puma Velocity Nitro 3 Running Shoes", brand: "Puma", link: "https://www.myntra.com/x/7", sale_price: "120 USD", availability: "in stock" },
  { id: "MYN-SLIDE", title: "Nike Victori One Slide Sandals", brand: "Nike", link: "https://www.myntra.com/x/8", sale_price: "2495 INR", availability: "in stock" },
] });

beforeAll(async () => {
  srv = await feedServer({ "/feed.json": { body: feed }, "/brand.json": { body: () => JSON.stringify({ products: [{ id: "NIKE-PEG41", title: "Nike Pegasus 41", brand: "Nike", link: "https://www.nike.com/in/t/pegasus-41", drop_mm: 10, weight_g: 289, midsole: "ReactX foam", heel_stack_mm: 37 }] }) } });
  await configureFeed("myntra-feed", { url: srv.url("/feed.json"), format: "json" });
  await configureFeed("nike-catalogue-feed", { url: srv.url("/brand.json"), format: "json" });
});
afterAll(async () => { await srv.close(); await prisma.$disconnect(); });

describe("product discovery pipeline", () => {
  it("skips unconfigured sources honestly as Not Connected", async () => {
    const amazon = await prisma.dataSource.findUniqueOrThrow({ where: { key: "amazon-paapi-in" } });
    const r = await runJob("PRODUCT_DISCOVERY", { trigger: "MANUAL", dataSourceId: amazon.id });
    expect(r.status).toBe("SKIPPED_NOT_CONNECTED");
    const job = await prisma.syncJob.findUniqueOrThrow({ where: { id: r.syncJobIds[0] } });
    expect(job.errorMessage).toMatch(/AMAZON_PAAPI_ACCESS_KEY/);
  });

  it("ingests a feed: matches listings, validates prices/URLs, drafts new generations", async () => {
    const src = await prisma.dataSource.findUniqueOrThrow({ where: { key: "myntra-feed" } });
    const r = await runJob("PRODUCT_DISCOVERY", { trigger: "MANUAL", dataSourceId: src.id });
    expect(r.status).toBe("SUCCEEDED");

    // exact match → listing active, verified, price recorded
    const peg = await prisma.retailerListing.findFirstOrThrow({ where: { externalId: "MYN-PEG41-1" }, include: { generation: true } });
    expect(peg.generation?.slug).toBe("nike-pegasus-41");
    expect(peg.status).toBe("ACTIVE");
    expect(Number(peg.price)).toBe(9999);
    expect(peg.sizesAvailable).toEqual(["UK 8", "UK 9", "UK 10"]);
    expect(await prisma.priceHistory.count({ where: { listingId: peg.id } })).toBe(1);
    const gen = await prisma.shoeGeneration.findUniqueOrThrow({ where: { slug: "nike-pegasus-41" } });
    expect(Number(gen.lowestPrice)).toBe(9999);

    // new generation of a known model → unpublished draft linked to previous generation + approval item
    const p42 = await prisma.shoeGeneration.findFirstOrThrow({ where: { name: "Pegasus 42" } });
    expect(p42.publishStatus).toBe("DRAFT");
    expect(p42.previousGenerationId).toBe(gen.id);
    const q42 = await prisma.verificationQueueItem.findFirstOrThrow({ where: { entityId: p42.id } });
    expect(q42.changeType).toBe("NEW_GENERATION");
    expect(q42.mode).toBe("APPROVAL");

    // unknown model of a known brand → NEW_MODEL draft
    const sky = await prisma.shoeGeneration.findFirstOrThrow({ where: { fullName: { contains: "Cielo Road" } } });
    expect((await prisma.verificationQueueItem.findFirstOrThrow({ where: { entityId: sky.id } })).changeType).toBe("NEW_MODEL");

    // price above MRP is rejected; disallowed domain rejected; non-INR rejected; sandals ignored
    const ghost = await prisma.retailerListing.findFirst({ where: { externalId: "MYN-BADPRICE" } });
    expect(ghost?.price ?? null).toBeNull();
    expect(await prisma.retailerListing.findFirst({ where: { externalId: "MYN-BADURL" } })).toBeNull();
    expect((await prisma.discoveryRecord.findFirstOrThrow({ where: { externalId: "MYN-BADURL" } })).status).toBe("INVALID");
    const usd = await prisma.retailerListing.findFirst({ where: { externalId: "MYN-USD" } });
    expect(usd?.price ?? null).toBeNull();
    expect((await prisma.discoveryRecord.findFirstOrThrow({ where: { externalId: "MYN-SLIDE" } })).status).toBe("IGNORED");
    expect(await prisma.shoeGeneration.count({ where: { fullName: { contains: "Slide" } } })).toBe(0);

    // admins notified about the new generation
    expect(await prisma.notification.count({ where: { type: "admin.new_generation" } })).toBeGreaterThan(0);
  });

  it("is idempotent: re-running discovery creates no duplicates", async () => {
    const before = { gens: await prisma.shoeGeneration.count(), listings: await prisma.retailerListing.count(), queue: await prisma.verificationQueueItem.count({ where: { status: "PENDING" } }), hist: await prisma.priceHistory.count() };
    const src = await prisma.dataSource.findUniqueOrThrow({ where: { key: "myntra-feed" } });
    await runJob("PRODUCT_DISCOVERY", { trigger: "MANUAL", dataSourceId: src.id });
    expect(await prisma.shoeGeneration.count()).toBe(before.gens);
    expect(await prisma.retailerListing.count()).toBe(before.listings);
    expect(await prisma.verificationQueueItem.count({ where: { status: "PENDING" } })).toBe(before.queue);
    expect(await prisma.priceHistory.count()).toBe(before.hist); // unchanged price → no new history row
  });

  it("records price history only on change and auto-applies verified prices", async () => {
    prices.peg = 9499;
    const src = await prisma.dataSource.findUniqueOrThrow({ where: { key: "myntra-feed" } });
    const r = await runJob("PRICE_SYNC", { trigger: "MANUAL", dataSourceId: src.id });
    expect(r.status).toBe("SUCCEEDED");
    const peg = await prisma.retailerListing.findFirstOrThrow({ where: { externalId: "MYN-PEG41-1" } });
    const hist = await prisma.priceHistory.findMany({ where: { listingId: peg.id }, orderBy: { recordedAt: "asc" } });
    expect(hist.map((h) => Number(h.price))).toEqual([9999, 9499]);
    expect(Number(hist[1].previousPrice)).toBe(9999);
    expect(hist[1].genuineDrop).toBe(false); // insufficient history → not "genuine"
    const g = await prisma.shoeGeneration.findUniqueOrThrow({ where: { slug: "nike-pegasus-41" } });
    expect(Number(g.lowestObservedPrice)).toBe(9499); // cache of the lowest recorded price
  });

  it("holds suspicious price drops for approval instead of publishing them", async () => {
    prices.nimbus = 2999; // −80 %
    const src = await prisma.dataSource.findUniqueOrThrow({ where: { key: "myntra-feed" } });
    await runJob("PRICE_SYNC", { trigger: "MANUAL", dataSourceId: src.id });
    const nim = await prisma.retailerListing.findFirstOrThrow({ where: { externalId: "MYN-NIM26-1" } });
    expect(Number(nim.price)).toBe(14999);
    const q = await prisma.verificationQueueItem.findFirstOrThrow({ where: { entityId: nim.id, changeType: "PRICE", status: "PENDING" } });
    expect(q.mode).toBe("APPROVAL");
    prices.nimbus = 14999;
  });

  it("detects spec changes from a brand catalogue and never overwrites without approval", async () => {
    const src = await prisma.dataSource.findUniqueOrThrow({ where: { key: "nike-catalogue-feed" } });
    const r = await runJob("BRAND_MONITOR", { trigger: "MANUAL", dataSourceId: src.id });
    expect(r.status).toBe("SUCCEEDED");
    const gen = await prisma.shoeGeneration.findUniqueOrThrow({ where: { slug: "nike-pegasus-41" }, include: { specification: true } });
    expect(gen.specification?.weightGrams).toBe(297); // sourced seed value kept — feed value not applied yet
    const q = await prisma.verificationQueueItem.findFirstOrThrow({ where: { entityId: gen.id, changeType: "SPEC_CHANGE", status: "PENDING" } });
    const fields = (q.proposedData as { changes: { field: string }[] }).changes.map((c) => c.field).sort();
    expect(fields).toEqual(["heelStackMm", "midsoleTechnology", "weightGrams"]); // drop 10 = same → not a change
    // midsoleTechnology differs from the seeded value → flagged as a conflict
    expect((q.conflicts as { field: string }[]).map((c) => c.field)).toContain("midsoleTechnology");
    const admin = await prisma.user.findUniqueOrThrow({ where: { email: "admin@test.local" } });
    await applyQueueItem(q.id, admin.id, "APPROVE", "Checked against nike.com");
    const after = await prisma.shoeGeneration.findUniqueOrThrow({ where: { id: gen.id }, include: { specification: true, specHistory: true } });
    expect(after.specification?.weightGrams).toBe(289);
    expect(after.specification?.version).toBe(2);
    const h = after.specHistory.find((x) => x.field === "weightGrams")!;
    expect(h.previousValue).toBe(297);
    expect(h.newValue).toBe(289);
    expect(h.approvalStatus).toBe("APPROVED");
    expect(h.approvedById).toBe(admin.id);
    // the older generation (Pegasus 40) is untouched
    const p40 = await prisma.shoeGeneration.findUniqueOrThrow({ where: { slug: "nike-pegasus-40" }, include: { specification: true } });
    expect(p40.specification?.weightGrams).toBe(288); // its own sourced value, untouched
  });

  it("publishes an approved new generation and activates its pending listing", async () => {
    const p42 = await prisma.shoeGeneration.findFirstOrThrow({ where: { name: "Pegasus 42" } });
    const q = await prisma.verificationQueueItem.findFirstOrThrow({ where: { entityId: p42.id, status: "PENDING" } });
    const admin = await prisma.user.findUniqueOrThrow({ where: { email: "admin@test.local" } });
    await applyQueueItem(q.id, admin.id, "APPROVE");
    const g = await prisma.shoeGeneration.findUniqueOrThrow({ where: { id: p42.id } });
    expect(g.publishStatus).toBe("PUBLISHED");
    const l = await prisma.retailerListing.findFirstOrThrow({ where: { externalId: "MYN-PEG42-1" } });
    expect(l.status).toBe("ACTIVE");
    expect(await prisma.auditLog.count({ where: { action: "queue.approve", entityId: q.id } })).toBe(1);
  });

  it("marks a failing source as ERROR and records the failure", async () => {
    await prisma.dataSource.update({ where: { key: "ajio-feed" }, data: { config: { url: srv.url("/missing.json") }, isApproved: true, rateLimitPerMinute: 600 } });
    const src = await prisma.dataSource.findUniqueOrThrow({ where: { key: "ajio-feed" } });
    const r = await runJob("PRODUCT_DISCOVERY", { trigger: "MANUAL", dataSourceId: src.id, attempt: 1, maxAttempts: 1 });
    expect(r.status).toBe("FAILED");
    const after = await prisma.dataSource.findUniqueOrThrow({ where: { id: src.id } });
    expect(after.lastError).toMatch(/404/);
    expect(await prisma.notification.count({ where: { type: "admin.sync_failed" } })).toBeGreaterThan(0);
  });

  it("uses retailer images only from retailer CDNs, shows them on cards and refreshes them on sync", async () => {
    const peg = await prisma.retailerListing.findFirstOrThrow({ where: { externalId: "MYN-PEG41-1" } });
    expect(peg.imageUrl).toBe("https://assets.myntassets.com/images/peg41-a.jpg");
    const nim = await prisma.retailerListing.findFirstOrThrow({ where: { externalId: "MYN-NIM26-1" } });
    expect(nim.imageUrl).toBeNull(); // not a retailer image host → never stored

    const gen = await prisma.shoeGeneration.findUniqueOrThrow({ where: { slug: "nike-pegasus-41" } });
    const [card] = await cardsWhere({ id: gen.id });
    expect(card.imageUrl).toBe(peg.imageUrl);
    expect(card.imageCredit).toBe("Image: Myntra");
    expect((await shoesMissingImages(500)).some((g) => g.id === gen.id)).toBe(false);

    pegImage = "https://assets.myntassets.com/images/peg41-b.jpg";
    const src = await prisma.dataSource.findUniqueOrThrow({ where: { key: "myntra-feed" } });
    await runJob("PRODUCT_DISCOVERY", { trigger: "MANUAL", dataSourceId: src.id });
    expect((await prisma.retailerListing.findUniqueOrThrow({ where: { id: peg.id } })).imageUrl).toBe(pegImage);
  });

  it("rotates through shoes that still have no photo", async () => {
    const a = await shoesMissingImages(5);
    expect(a).toHaveLength(5);
    expect(new Set(a.map((g) => g.id)).size).toBe(5);
    const all = await shoesMissingImages(100000);
    expect(new Set(all.map((g) => g.id)).size).toBe(all.length); // no duplicates when the batch wraps around
  });
});
