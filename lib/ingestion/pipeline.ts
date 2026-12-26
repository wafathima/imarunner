/**
 * Ingestion pipeline (Module 21 C/D). Every item from every connector passes through here:
 *   validate → identify brand/model → match generation → duplicate check → validate
 *   specs/prices/URLs → record provenance → apply automatically OR queue for approval.
 * Nothing is fabricated: missing values stay missing.
 */
import { imageHostAllowed } from "../admin/retailer-links";
import type { ChangeType, DataSource, DiscoveryStatus, DiscoveryType, Prisma, Retailer, RetailerListing } from "@prisma/client";
import { prisma } from "../db";
import { sha256 } from "../crypto";
import { notifyAdmins } from "../notify";
import { getSetting } from "../settings";
import { detectPriceDrop } from "../prices";
import type { NormalizedItem } from "../connectors/types";
import { classifyAgainstCatalogue, parseProductTitle, type ParsedIdentity } from "../validation/identity";
import { validatePrice, validateProductName, validateUrl } from "../validation/commerce";
import { diffSpecs, type SpecRecord } from "../validation/specs";
import { createDraftGeneration, loadIdentityIndex, recomputeGenerationPricing, type IdentityIndex } from "./catalogue";
import { getRuleMode } from "./rules";
import { applyQueueItem } from "./approvals";
import { evaluateAlertsForGeneration } from "./alerts";

export type PipelineMode = "discovery" | "offers" | "stock";

export interface PipelineStats {
  processed: number;
  created: number;
  updated: number;
  queued: number;
  skipped: number;
  invalid: number;
  errors: number;
}

export interface PipelineContext {
  source: DataSource & { retailer: Retailer | null };
  syncJobId: string | null;
  mode: PipelineMode;
  log: (level: "DEBUG" | "INFO" | "WARN" | "ERROR", message: string, context?: Record<string, unknown>) => Promise<void>;
  stats: PipelineStats;
  index?: IdentityIndex;
}

export const emptyStats = (): PipelineStats => ({ processed: 0, created: 0, updated: 0, queued: 0, skipped: 0, invalid: 0, errors: 0 });

const originFor = (s: DataSource) => (s.type === "BRAND_CATALOG" || s.type === "PRESS_RSS" ? "OFFICIAL" : s.type === "MANUAL" ? "MANUAL" : "RETAILER") as "OFFICIAL" | "MANUAL" | "RETAILER";

function stableHash(item: NormalizedItem) {
  const { kind, externalId, title, specs, description, releaseDate, releaseStatus, colourway, url } = item;
  return sha256(JSON.stringify({ kind, externalId, title, specs: specs ?? null, description: description ?? null, releaseDate: releaseDate ?? null, releaseStatus: releaseStatus ?? null, colourway: colourway ?? null, url: kind === "announcement" ? url : null }));
}

async function recordDiscovery(
  ctx: PipelineContext,
  item: NormalizedItem,
  type: DiscoveryType,
  status: DiscoveryStatus,
  extra: { parsed?: ParsedIdentity; matchedGenerationId?: string | null; duplicateOfId?: string | null; issues?: string[]; hash?: string } = {}
) {
  const brandId = extra.parsed?.brandSlug ? ctx.index!.brands.find((b) => b.slug === extra.parsed!.brandSlug)?.id ?? null : null;
  const hash = extra.hash ?? stableHash(item) + ":" + type;
  return prisma.discoveryRecord.upsert({
    where: { dataSourceId_payloadHash: { dataSourceId: ctx.source.id, payloadHash: hash } },
    create: {
      dataSourceId: ctx.source.id,
      syncJobId: ctx.syncJobId,
      type,
      status,
      externalId: item.externalId,
      rawTitle: item.title.slice(0, 500),
      sourceUrl: item.url ?? null,
      payload: item as unknown as Prisma.InputJsonValue,
      payloadHash: hash,
      brandId,
      parsedModel: extra.parsed?.model ?? null,
      parsedGeneration: extra.parsed?.generationLabel ?? null,
      matchedGenerationId: extra.matchedGenerationId ?? null,
      duplicateOfId: extra.duplicateOfId ?? null,
      confidence: extra.parsed?.confidence ?? null,
      validationIssues: (extra.issues ?? extra.parsed?.issues ?? []) as Prisma.InputJsonValue,
    },
    update: {},
  });
}

async function queueChange(
  ctx: PipelineContext | null,
  changeType: ChangeType,
  data: { title: string; entityType: string; entityId: string | null; current?: unknown; proposed: unknown; conflicts?: unknown[]; sourceUrl?: string | null; discoveryRecordId?: string | null; priority?: number; dataSourceId?: string | null; forceApproval?: boolean }
) {
  // Suspicious or low-confidence items always need a human, whatever the configured rule says.
  const mode = data.forceApproval ? "APPROVAL" : await getRuleMode(changeType);
  // supersede an older pending proposal for the same entity/change
  if (data.entityId) {
    await prisma.verificationQueueItem.updateMany({ where: { entityId: data.entityId, changeType, status: "PENDING" }, data: { status: "SUPERSEDED" } });
  }
  const item = await prisma.verificationQueueItem.create({
    data: {
      changeType,
      mode,
      title: data.title.slice(0, 300),
      entityType: data.entityType,
      entityId: data.entityId,
      currentData: (data.current ?? undefined) as Prisma.InputJsonValue | undefined,
      proposedData: data.proposed as Prisma.InputJsonValue,
      conflicts: (data.conflicts ?? []) as Prisma.InputJsonValue,
      sourceUrl: data.sourceUrl ?? null,
      dataSourceId: data.dataSourceId ?? ctx?.source.id ?? null,
      discoveryRecordId: data.discoveryRecordId ?? null,
      priority: data.priority ?? 0,
    },
  });
  if (mode === "AUTO") {
    await applyQueueItem(item.id, null, "APPROVE", "Applied automatically by publishing rule");
    return { item, applied: true };
  }
  if (ctx) ctx.stats.queued++;
  return { item, applied: false };
}

export async function processItems(ctx: PipelineContext, items: NormalizedItem[]) {
  ctx.index = ctx.index ?? (await loadIdentityIndex());
  for (const item of items) {
    ctx.stats.processed++;
    try {
      const nameIssues = validateProductName(item.title);
      if (nameIssues.length) {
        ctx.stats.invalid++;
        await recordDiscovery(ctx, item, "NEW_PRODUCT", "INVALID", { issues: nameIssues });
        await ctx.log("WARN", "validation_failed: product name", { externalId: item.externalId, issues: nameIssues });
        continue;
      }
      if (ctx.source.retailerId && item.kind === "product") await handleRetailerItem(ctx, item);
      else await handleCatalogueItem(ctx, item);
    } catch (e) {
      ctx.stats.errors++;
      await ctx.log("ERROR", `Item failed: ${(e as Error).message}`, { externalId: item.externalId });
    }
  }
}

// ───────────────────────── Retailer items ─────────────────────────

async function handleRetailerItem(ctx: PipelineContext, item: NormalizedItem) {
  const retailer = ctx.source.retailer!;
  const listing = await prisma.retailerListing.findUnique({ where: { retailerId_externalId: { retailerId: retailer.id, externalId: item.externalId } } });
  if (listing) {
    await applyListingUpdate(ctx, listing, retailer, item);
    return;
  }
  if (ctx.mode === "stock") { ctx.stats.skipped++; return; }

  const parsed = parseProductTitle(item.title, ctx.index!.brands, ctx.index!.models, { brand: item.brand ?? undefined });
  if (!parsed.isRunningShoe) {
    ctx.stats.skipped++;
    await recordDiscovery(ctx, item, "NEW_LISTING", "IGNORED", { parsed });
    return;
  }
  const urlCheck = validateUrl(item.url, retailer.allowedDomains);
  if (!urlCheck.valid) {
    ctx.stats.invalid++;
    await recordDiscovery(ctx, item, "NEW_LISTING", "INVALID", { parsed, issues: [...parsed.issues, ...urlCheck.issues] });
    await ctx.log("WARN", "validation_failed: listing URL", { externalId: item.externalId, issues: urlCheck.issues });
    return;
  }
  if (!parsed.brandSlug || !parsed.model) {
    ctx.stats.invalid++;
    await recordDiscovery(ctx, item, "NEW_LISTING", "INVALID", { parsed });
    return;
  }
  const verdict = classifyAgainstCatalogue(parsed, ctx.index!.generations);
  const minConfidence = await getSetting("discovery.minConfidence");

  // Create the listing in PENDING_MATCH; it becomes ACTIVE once matched/approved.
  const newListing = await prisma.retailerListing.create({
    data: {
      retailerId: retailer.id,
      externalId: item.externalId,
      title: item.title.slice(0, 500),
      url: urlCheck.normalized!,
      affiliateUrl: validateUrl(item.affiliateUrl, retailer.allowedDomains).normalized ?? null,
      imageUrl: item.imageUrl && imageHostAllowed(item.imageUrl) ? item.imageUrl : null,
      currency: (item.currency ?? "INR").toUpperCase(),
      status: "PENDING_MATCH",
      dataSourceId: ctx.source.id,
    },
  });
  ctx.stats.created++;

  if (verdict.kind === "exact" && parsed.confidence >= minConfidence) {
    const gen = await prisma.shoeGeneration.findUniqueOrThrow({ where: { id: verdict.generationId } });
    const rec = await recordDiscovery(ctx, item, "NEW_LISTING", "NEW", { parsed, matchedGenerationId: gen.id });
    const { applied } = await queueChange(ctx, "NEW_LISTING", {
      title: `New ${retailer.name} listing for ${gen.fullName}`,
      entityType: "listing",
      entityId: newListing.id,
      proposed: { listingId: newListing.id, generationId: gen.id, item },
      sourceUrl: urlCheck.normalized,
      discoveryRecordId: rec.id,
    });
    await prisma.discoveryRecord.update({ where: { id: rec.id }, data: { status: applied ? "AUTO_APPLIED" : "QUEUED" } });
    if (applied) {
      const fresh = await prisma.retailerListing.findUniqueOrThrow({ where: { id: newListing.id } });
      await applyListingUpdate(ctx, fresh, retailer, item);
    }
    if (parsed.colourway) await maybeQueueColourway(ctx, gen.id, gen.fullName, parsed.colourway, item, rec.id);
    return;
  }

  if (verdict.kind === "exact" || verdict.kind === "probable") {
    const genId = verdict.generationId;
    const gen = await prisma.shoeGeneration.findUniqueOrThrow({ where: { id: genId } });
    const rec = await recordDiscovery(ctx, item, "NEW_LISTING", "QUEUED", { parsed, matchedGenerationId: genId, duplicateOfId: genId });
    await queueChange(ctx, "NEW_LISTING", {
      title: `Confirm match: "${item.title.slice(0, 80)}" → ${gen.fullName}`,
      entityType: "listing",
      entityId: newListing.id,
      proposed: { listingId: newListing.id, generationId: genId, similarity: verdict.kind === "probable" ? verdict.similarity : null, confidence: parsed.confidence, item },
      sourceUrl: urlCheck.normalized,
      discoveryRecordId: rec.id,
      forceApproval: true, // low-confidence matches are never auto-applied
    });
    await primeListing(ctx, newListing.id, retailer, item);
    return;
  }

  await createNewProductDraft(ctx, item, parsed, verdict, newListing.id);
  await primeListing(ctx, newListing.id, retailer, item);
}

/** Record the first observed price of a not-yet-matched listing (hidden until matched/approved). */
async function primeListing(ctx: PipelineContext, listingId: string, retailer: Retailer, item: NormalizedItem) {
  const fresh = await prisma.retailerListing.findUniqueOrThrow({ where: { id: listingId } });
  await applyListingUpdate(ctx, fresh, retailer, item);
}

async function maybeQueueColourway(ctx: PipelineContext, generationId: string, fullName: string, colourway: string, item: NormalizedItem, discoveryRecordId: string | null) {
  const exists = await prisma.shoeVariant.findUnique({ where: { generationId_colourway: { generationId, colourway } } });
  if (exists) return;
  const pending = await prisma.verificationQueueItem.findFirst({ where: { changeType: "NEW_COLOURWAY", entityId: generationId, status: "PENDING", proposedData: { path: ["colourway"], equals: colourway } } });
  if (pending) return;
  const rec = await recordDiscovery(ctx, { ...item, colourway }, "NEW_COLOURWAY", "QUEUED", { matchedGenerationId: generationId });
  await prisma.verificationQueueItem.updateMany({ where: { changeType: "NEW_COLOURWAY", entityId: generationId, status: "PENDING", proposedData: { path: ["colourway"], equals: colourway } }, data: { status: "SUPERSEDED" } });
  const mode = await getRuleMode("NEW_COLOURWAY");
  const q = await prisma.verificationQueueItem.create({
    data: { changeType: "NEW_COLOURWAY", mode, title: `New colourway for ${fullName}: ${colourway}`, entityType: "generation", entityId: generationId, proposedData: { colourway, imageUrl: item.imageUrl ?? null }, sourceUrl: item.url ?? null, dataSourceId: ctx.source.id, discoveryRecordId: discoveryRecordId ?? rec.id },
  });
  if (mode === "AUTO") await applyQueueItem(q.id, null, "APPROVE", "Applied automatically by publishing rule");
  else ctx.stats.queued++;
}

async function createNewProductDraft(
  ctx: PipelineContext,
  item: NormalizedItem,
  parsed: ParsedIdentity,
  verdict: ReturnType<typeof classifyAgainstCatalogue>,
  listingId: string | null
) {
  const brand = ctx.index!.brands.find((b) => b.slug === parsed.brandSlug);
  if (!brand || !parsed.model) {
    ctx.stats.invalid++;
    await recordDiscovery(ctx, item, item.kind === "announcement" ? "ANNOUNCEMENT" : "NEW_PRODUCT", "INVALID", { parsed });
    return;
  }
  const isNewGen = verdict.kind === "same_model_new_generation";
  const type: DiscoveryType = item.kind === "announcement" || item.releaseStatus === "UPCOMING" || item.releaseStatus === "ANNOUNCED" ? "UPCOMING_RELEASE" : isNewGen ? "NEW_GENERATION" : "NEW_PRODUCT";
  // duplicate prevention: same identity already discovered and pending/approved?
  const hash = sha256(`identity:${parsed.brandSlug}|${(parsed.model ?? "").toLowerCase()}|${(parsed.generationLabel ?? "").toLowerCase()}`);
  const prior = await prisma.discoveryRecord.findFirst({ where: { payloadHash: hash, status: { in: ["QUEUED", "APPROVED", "AUTO_APPLIED"] } } });
  if (prior) {
    ctx.stats.skipped++;
    if (listingId && prior.matchedGenerationId) await prisma.retailerListing.update({ where: { id: listingId }, data: { generationId: prior.matchedGenerationId } });
    return;
  }
  const modelId = isNewGen ? ctx.index!.models.find((m) => m.brandSlug === brand.slug && m.name.toLowerCase() === verdict.modelName.toLowerCase())?.id ?? null : parsed.modelId;
  const { generation } = await createDraftGeneration({
    brandId: brand.id,
    brandName: brand.name,
    modelName: isNewGen ? verdict.modelName : parsed.model,
    modelId,
    generationLabel: parsed.generationLabel,
    generationNumber: parsed.generationNumber,
    gender: item.gender ?? parsed.gender,
    description: item.description,
    officialUrl: ctx.source.type === "BRAND_CATALOG" ? item.url : null,
    releaseDate: item.releaseDate ?? null,
    releaseStatus: item.kind === "announcement" ? "ANNOUNCED" : item.releaseStatus ?? "RELEASED",
    previousGenerationId: isNewGen ? verdict.previousGenerationId : null,
    specs: item.specs,
    origin: originFor(ctx.source),
    dataSourceId: ctx.source.id,
    sourceUrl: item.url,
  });
  ctx.stats.created++;
  ctx.index!.generations.push({ id: generation.id, brandSlug: brand.slug, model: isNewGen ? verdict.modelName : parsed.model, generationLabel: parsed.generationLabel, fullName: generation.fullName });
  if (listingId) await prisma.retailerListing.update({ where: { id: listingId }, data: { generationId: generation.id } });

  const rec = await prisma.discoveryRecord.create({
    data: {
      dataSourceId: ctx.source.id, syncJobId: ctx.syncJobId, type, status: "QUEUED", externalId: item.externalId, rawTitle: item.title.slice(0, 500),
      sourceUrl: item.url ?? null, payload: item as unknown as Prisma.InputJsonValue, payloadHash: hash, brandId: brand.id,
      parsedModel: parsed.model, parsedGeneration: parsed.generationLabel, matchedGenerationId: generation.id, confidence: parsed.confidence,
      validationIssues: parsed.issues as Prisma.InputJsonValue,
    },
  });
  const changeType: ChangeType = isNewGen ? "NEW_GENERATION" : "NEW_MODEL";
  await queueChange(ctx, changeType, {
    title: `${isNewGen ? "New generation" : "New shoe"} discovered: ${generation.fullName}`,
    entityType: "generation",
    entityId: generation.id,
    proposed: { generationId: generation.id, fullName: generation.fullName, parsed, item, previousGenerationId: generation.previousGenerationId },
    sourceUrl: item.url,
    discoveryRecordId: rec.id,
    priority: isNewGen ? 2 : 1,
  });
  await notifyAdmins(isNewGen ? "admin.new_generation" : "admin.new_shoe", `${isNewGen ? "New generation" : "New running shoe"} discovered: ${generation.fullName}`, `Source: ${ctx.source.name}. Draft created and awaiting approval.`, { link: "/admin/approvals", dedupeKey: generation.id });
}

// ───────────────────────── Catalogue / announcements ─────────────────────────

async function handleCatalogueItem(ctx: PipelineContext, item: NormalizedItem) {
  const parsed = parseProductTitle(item.title, ctx.index!.brands, ctx.index!.models, { brand: item.brand ?? ctx.index!.brands.find((b) => b.id === ctx.source.brandId)?.name });
  if (item.kind === "product" && !parsed.isRunningShoe) { ctx.stats.skipped++; return; }
  const verdict = classifyAgainstCatalogue(parsed, ctx.index!.generations);

  if (verdict.kind === "exact") {
    await detectCatalogueChanges(ctx, item, parsed, verdict.generationId);
    return;
  }
  if (item.kind === "announcement" && (!parsed.brandSlug || !parsed.model || !parsed.generationLabel)) {
    // General news — queue for editorial review without creating a product draft.
    const existing = await prisma.discoveryRecord.findUnique({ where: { dataSourceId_payloadHash: { dataSourceId: ctx.source.id, payloadHash: stableHash(item) + ":ANNOUNCEMENT" } } });
    if (existing) { ctx.stats.skipped++; return; }
    const rec = await recordDiscovery(ctx, item, "ANNOUNCEMENT", "QUEUED", { parsed });
    await queueChange(ctx, "RELEASE_INFO", { title: `Announcement: ${item.title}`, entityType: "announcement", entityId: null, proposed: { item, parsed }, sourceUrl: item.url, discoveryRecordId: rec.id });
    return;
  }
  if (verdict.kind === "probable") {
    const existing = await prisma.discoveryRecord.findUnique({ where: { dataSourceId_payloadHash: { dataSourceId: ctx.source.id, payloadHash: stableHash(item) + ":NEW_PRODUCT" } } });
    if (existing) { ctx.stats.skipped++; return; }
    await recordDiscovery(ctx, item, "NEW_PRODUCT", "DUPLICATE", { parsed, duplicateOfId: verdict.generationId, matchedGenerationId: verdict.generationId, issues: [...parsed.issues, `probable_duplicate:${verdict.similarity}`] });
    ctx.stats.skipped++;
    return;
  }
  await createNewProductDraft(ctx, item, parsed, verdict, null);
}

async function detectCatalogueChanges(ctx: PipelineContext, item: NormalizedItem, parsed: ParsedIdentity, generationId: string) {
  const gen = await prisma.shoeGeneration.findUniqueOrThrow({ where: { id: generationId }, include: { specification: true } });
  const hashBase = stableHash(item);
  const seen = await prisma.discoveryRecord.findFirst({ where: { dataSourceId: ctx.source.id, payloadHash: { startsWith: hashBase } } });
  if (seen) { ctx.stats.skipped++; return; }

  let changed = false;
  if (item.specs) {
    const changes = diffSpecs(gen.specification as unknown as SpecRecord | null, item.specs);
    if (changes.length) {
      changed = true;
      const conflicts = changes.filter((c) => c.conflict);
      const rec = await recordDiscovery(ctx, item, "SPEC_UPDATE", "QUEUED", { parsed, matchedGenerationId: gen.id, hash: hashBase + ":SPEC_UPDATE" });
      await queueChange(ctx, "SPEC_CHANGE", {
        title: `Specification ${conflicts.length ? "conflict" : "update"}: ${gen.fullName} (${changes.map((c) => c.field).join(", ")})`,
        entityType: "specification",
        entityId: gen.id,
        current: Object.fromEntries(changes.map((c) => [c.field, c.previous])),
        proposed: { changes, origin: originFor(ctx.source) },
        conflicts,
        sourceUrl: item.url,
        discoveryRecordId: rec.id,
        priority: changes.some((c) => c.major) ? 2 : 1,
      });
      if (conflicts.length) {
        await prisma.shoeGeneration.update({ where: { id: gen.id }, data: { verificationStatus: "CONFLICT" } });
        await notifyAdmins("admin.spec_conflict", `Conflicting specifications for ${gen.fullName}`, `${ctx.source.name} reports different values for: ${conflicts.map((c) => `${c.field} (${JSON.stringify(c.previous)} → ${JSON.stringify(c.next)})`).join("; ")}`, { link: "/admin/specifications", severity: "warning", dedupeKey: `${gen.id}:${hashBase}` });
      }
    }
  }
  if (item.description && item.description.trim() && item.description.trim() !== (gen.description ?? "").trim()) {
    changed = true;
    const rec = await recordDiscovery(ctx, item, "DESCRIPTION_UPDATE", "QUEUED", { parsed, matchedGenerationId: gen.id, hash: hashBase + ":DESCRIPTION_UPDATE" });
    await queueChange(ctx, "DESCRIPTION", { title: `Description update: ${gen.fullName}`, entityType: "generation", entityId: gen.id, current: { description: gen.description }, proposed: { description: item.description.slice(0, 5000) }, sourceUrl: item.url, discoveryRecordId: rec.id });
  }
  if (item.releaseStatus === "DISCONTINUED" && gen.releaseStatus !== "DISCONTINUED") {
    changed = true;
    const rec = await recordDiscovery(ctx, item, "DISCONTINUED", "QUEUED", { parsed, matchedGenerationId: gen.id, hash: hashBase + ":DISCONTINUED" });
    await queueChange(ctx, "DISCONTINUED", { title: `Discontinued: ${gen.fullName}`, entityType: "generation", entityId: gen.id, current: { releaseStatus: gen.releaseStatus }, proposed: { releaseStatus: "DISCONTINUED" }, sourceUrl: item.url, discoveryRecordId: rec.id });
  } else if ((item.releaseStatus && item.releaseStatus !== gen.releaseStatus) || (item.releaseDate && gen.releaseDate?.toISOString().slice(0, 10) !== item.releaseDate.slice(0, 10))) {
    changed = true;
    const rec = await recordDiscovery(ctx, item, "UPCOMING_RELEASE", "QUEUED", { parsed, matchedGenerationId: gen.id, hash: hashBase + ":RELEASE" });
    await queueChange(ctx, "RELEASE_INFO", { title: `Release info: ${gen.fullName}`, entityType: "generation", entityId: gen.id, current: { releaseStatus: gen.releaseStatus, releaseDate: gen.releaseDate }, proposed: { releaseStatus: item.releaseStatus ?? gen.releaseStatus, releaseDate: item.releaseDate ?? null }, sourceUrl: item.url, discoveryRecordId: rec.id });
  }
  if (parsed.colourway || item.colourway) { await maybeQueueColourway(ctx, gen.id, gen.fullName, (item.colourway ?? parsed.colourway)!, item, null); }
  if (!changed) {
    await recordDiscovery(ctx, item, "SPEC_UPDATE", "IGNORED", { parsed, matchedGenerationId: gen.id, hash: hashBase + ":NOCHANGE" });
    ctx.stats.skipped++;
  } else ctx.stats.updated++;
}

// ───────────────────────── Listings: price / stock / links ─────────────────────────

export async function applyListingUpdate(ctx: PipelineContext, listing: RetailerListing, retailer: Retailer, item: NormalizedItem, opts: { force?: boolean } = {}) {
  const now = new Date();
  const rules = await getSetting("prices.rules");
  const data: Prisma.RetailerListingUpdateInput = { lastCheckedAt: now };
  let changed = false;

  // Stock
  if (item.inStock !== undefined && item.inStock !== null && (await getRuleMode("STOCK")) === "AUTO") {
    if (listing.inStock !== item.inStock || JSON.stringify([...listing.sizesAvailable].sort()) !== JSON.stringify([...(item.sizes ?? [])].sort())) {
      data.inStock = item.inStock;
      data.sizesAvailable = item.sizes ?? [];
      await prisma.stockHistory.create({ data: { listingId: listing.id, inStock: item.inStock, sizes: item.sizes ?? [], syncJobId: ctx.syncJobId } });
      changed = true;
      if (listing.inStock === true && item.inStock === false && listing.generationId) {
        const gen = await prisma.shoeGeneration.findUnique({ where: { id: listing.generationId } });
        await notifyAdmins("admin.product_unavailable", `${gen?.fullName ?? listing.title} is out of stock at ${retailer.name}`, `Listing ${listing.externalId} reported unavailable.`, { link: "/admin/prices", dedupeKey: `${listing.id}:${now.toISOString().slice(0, 10)}`, email: false });
      }
    }
  }

  if (ctx.mode !== "stock") {
    // Product image — retailer CDN links only; refreshed on every sync (Amazon requires PA-API content to stay current).
    if (item.imageUrl && item.imageUrl !== listing.imageUrl && imageHostAllowed(item.imageUrl)) data.imageUrl = item.imageUrl;
    // Affiliate link
    if (item.affiliateUrl) {
      const a = validateUrl(item.affiliateUrl, retailer.allowedDomains);
      if (a.valid && a.normalized !== listing.affiliateUrl && (await getRuleMode("AFFILIATE_LINK")) === "AUTO") { data.affiliateUrl = a.normalized; changed = true; }
      if (!a.valid) await ctx.log("WARN", "validation_failed: affiliate URL", { listingId: listing.id, issues: a.issues });
    }
    // Price
    if (item.price !== undefined && item.price !== null) {
      const prev = listing.price ? Number(listing.price) : null;
      const v = validatePrice({ price: item.price, mrp: item.mrp ?? null, currency: item.currency ?? listing.currency }, prev, rules);
      if (!v.valid) {
        ctx.stats.invalid++;
        await ctx.log("WARN", "validation_failed: price", { listingId: listing.id, issues: v.issues, price: item.price, mrp: item.mrp, currency: item.currency });
      } else if (v.needsReview && !opts.force) {
        await queueChange(null, "PRICE", {
          title: `Suspicious price change at ${retailer.name}: ${listing.title.slice(0, 60)} (${prev} → ${v.price})`,
          entityType: "listing", entityId: listing.id, current: { price: prev, mrp: listing.mrp }, proposed: { item, issues: v.issues },
          conflicts: v.issues, sourceUrl: listing.url, dataSourceId: ctx.source.id, priority: 1, forceApproval: true,
        });
        ctx.stats.queued++;
      } else if ((await getRuleMode("PRICE")) === "AUTO" || opts.force) {
        const prevMrp = listing.mrp ? Number(listing.mrp) : null;
        if (v.price !== prev || v.mrp !== prevMrp) {
          const history = await prisma.priceHistory.findMany({ where: { listingId: listing.id }, orderBy: { recordedAt: "asc" }, select: { price: true, recordedAt: true } });
          const windowDays = await getSetting("prices.dropWindowDays");
          const minDrop = await getSetting("prices.genuineDropMinPct");
          const drop = detectPriceDrop(history.map((h) => ({ price: Number(h.price), recordedAt: h.recordedAt })), v.price!, { windowDays, minDropPct: minDrop, now });
          await prisma.priceHistory.create({
            data: {
              listingId: listing.id, generationId: listing.generationId, retailerId: retailer.id, size: null, mrp: v.mrp, price: v.price!,
              discountPct: v.discountPct, currency: v.currency, sourceUrl: listing.url, dataSourceId: ctx.source.id, syncJobId: ctx.syncJobId,
              previousPrice: prev, dropPct: drop.isDrop ? drop.dropPct : null, genuineDrop: drop.genuine, recordedAt: now,
            },
          });
          data.price = v.price;
          data.mrp = v.mrp;
          data.currency = v.currency;
          data.lastChangedAt = now;
          changed = true;
          if (drop.genuine && listing.generationId) await notifyWishlistDrop(listing.generationId, retailer.name, v.price!, drop.dropPct, listing.id);
          const major = await getSetting("prices.majorDropPct");
          if (drop.genuine && (drop.dropPct ?? 0) >= major && listing.generationId) {
            const gen = await prisma.shoeGeneration.findUnique({ where: { id: listing.generationId } });
            await notifyAdmins("admin.major_price_drop", `Major price drop: ${gen?.fullName ?? listing.title} at ${retailer.name}`, `Now ₹${v.price} — ${drop.dropPct}% below the ${windowDays}-day median (₹${drop.baseline}).`, { link: `/price-history/${gen?.slug ?? ""}`, dedupeKey: `${listing.id}:${v.price}`, email: false });
          }
        }
        if (listing.status === "ACTIVE" && !listing.verified && ctx.source.isApproved) data.verified = true;
      }
    }
  }
  if (listing.status === "UNAVAILABLE") { data.status = "ACTIVE"; changed = true; }
  await prisma.retailerListing.update({ where: { id: listing.id }, data });
  if (changed) ctx.stats.updated++;
  if (listing.generationId) {
    await recomputeGenerationPricing(listing.generationId);
    if (changed) await evaluateAlertsForGeneration(listing.generationId);
  }
}

/** Tell everyone who saved this shoe about a genuine (median-based) price drop. */
async function notifyWishlistDrop(generationId: string, retailerName: string, price: number, dropPct: number | null, listingId: string) {
  const gen = await prisma.shoeGeneration.findUnique({ where: { id: generationId } });
  if (!gen) return;
  const owners = await prisma.wishlistItem.findMany({ where: { generationId }, select: { wishlist: { select: { userId: true } } } });
  const { notifyUser } = await import("../notify");
  for (const userId of new Set(owners.map((o) => o.wishlist.userId))) {
    await notifyUser(userId, "price_drop", `Price drop on your saved ${gen.fullName}`, `Now ₹${price.toLocaleString("en-IN")} at ${retailerName}${dropPct ? ` — ${dropPct}% below its recent typical price` : ""}.`, { link: `/shoe/${gen.slug}`, dedupeKey: `wishdrop:${listingId}:${price}`, emailPref: "notifyWishlist" });
  }
}

/** Listings an authoritative API no longer returns are marked unavailable (never deleted). */
export async function markMissingListings(ctx: PipelineContext, requested: string[], returned: Set<string>) {
  for (const externalId of requested.filter((x) => !returned.has(x))) {
    const l = await prisma.retailerListing.findUnique({ where: { retailerId_externalId: { retailerId: ctx.source.retailerId!, externalId } }, include: { generation: true } });
    if (!l || l.status !== "ACTIVE") continue;
    await prisma.retailerListing.update({ where: { id: l.id }, data: { status: "UNAVAILABLE", inStock: false, lastCheckedAt: new Date() } });
    await prisma.stockHistory.create({ data: { listingId: l.id, inStock: false, sizes: [], syncJobId: ctx.syncJobId } });
    ctx.stats.updated++;
    if (l.generationId) await recomputeGenerationPricing(l.generationId);
    await notifyAdmins("admin.product_unavailable", `${l.generation?.fullName ?? l.title} no longer available at ${ctx.source.retailer?.name}`, `The retailer API did not return listing ${externalId}.`, { link: "/admin/prices", dedupeKey: `${l.id}:missing:${new Date().toISOString().slice(0, 10)}`, email: false });
  }
}
