/** Applies or rejects verification-queue items. Every change is versioned in specification_history. */
import type { Prisma, VerificationQueueItem } from "@prisma/client";
import { notifyShoeChanged } from "../indexnow";
import { prisma } from "../db";
import { audit } from "../audit";
import { notifyUser } from "../notify";
import type { SpecChange } from "../validation/specs";
import { recomputeGenerationPricing } from "./catalogue";
import { emptyStats } from "./pipeline";
import type { NormalizedItem } from "../connectors/types";

export type Decision = "APPROVE" | "REJECT";

type Tx = Prisma.TransactionClient;
const J = (v: unknown) => (v === undefined ? undefined : (JSON.parse(JSON.stringify(v ?? null)) as Prisma.InputJsonValue));

async function history(tx: Tx, q: VerificationQueueItem, generationId: string | null, entityType: string, entityId: string, field: string, prev: unknown, next: unknown, status: "APPROVED" | "REJECTED", adminId: string | null, origin: "OFFICIAL" | "RETAILER" | "MANUAL" | "EDITORIAL" = "OFFICIAL") {
  await tx.specificationHistory.create({
    data: { generationId, entityType, entityId, field, previousValue: J(prev), newValue: J(next), origin, dataSourceId: q.dataSourceId, sourceUrl: q.sourceUrl, approvalStatus: status, approvedById: adminId, queueItemId: q.id },
  });
}

export async function applyQueueItem(id: string, adminId: string | null, decision: Decision, note?: string, overrides?: Record<string, unknown>) {
  const q = await prisma.verificationQueueItem.findUniqueOrThrow({ where: { id } });
  if (q.status !== "PENDING") throw new Error(`Queue item already ${q.status.toLowerCase()}`);
  const p = (q.proposedData ?? {}) as Record<string, unknown>;
  const approve = decision === "APPROVE";
  let afterCommit: Array<() => Promise<unknown>> = [];

  await prisma.$transaction(async (tx) => {
    switch (q.changeType) {
      case "NEW_MODEL":
      case "NEW_GENERATION": {
        const gen = await tx.shoeGeneration.findUnique({ where: { id: q.entityId! }, include: { model: { include: { brand: true } } } });
        if (!gen) break;
        if (approve) {
          const o = overrides ?? {};
          await tx.shoeGeneration.update({
            where: { id: gen.id },
            data: {
              publishStatus: "PUBLISHED", verificationStatus: "VERIFIED", deletedAt: null,
              ...(typeof o.generationLabel === "string" ? { generationLabel: o.generationLabel } : {}),
              ...(typeof o.previousGenerationId === "string" ? { previousGenerationId: o.previousGenerationId } : {}),
            },
          });
          await tx.retailerListing.updateMany({ where: { generationId: gen.id, status: "PENDING_MATCH" }, data: { status: "ACTIVE", verified: true } });
          await history(tx, q, gen.id, "generation", gen.id, "publishStatus", "DRAFT", "PUBLISHED", "APPROVED", adminId);
          afterCommit.push(async () => {
            await recomputeGenerationPricing(gen.id);
            const fans = await prisma.userProfile.findMany({ where: { notifyNewReleases: true, favouriteBrandIds: { has: gen.model.brandId } } });
            for (const f of fans) await notifyUser(f.userId, "new_release", `New from ${gen.model.brand.name}: ${gen.fullName}`, `${gen.fullName} has been added to I’m a Runner.`, { link: `/shoe/${gen.slug}`, dedupeKey: `release:${gen.id}`, emailPref: "notifyNewReleases" });
          });
        } else {
          await tx.shoeGeneration.update({ where: { id: gen.id }, data: { publishStatus: "ARCHIVED", deletedAt: new Date() } });
          await tx.retailerListing.updateMany({ where: { generationId: gen.id }, data: { generationId: null, status: "PENDING_MATCH" } });
          await history(tx, q, gen.id, "generation", gen.id, "publishStatus", "DRAFT", "ARCHIVED", "REJECTED", adminId);
        }
        break;
      }
      case "NEW_LISTING": {
        const listingId = (p.listingId as string) ?? q.entityId!;
        const generationId = (overrides?.generationId as string) ?? (p.generationId as string);
        if (approve) {
          await tx.retailerListing.update({ where: { id: listingId }, data: { generationId, status: "ACTIVE", verified: true } });
          await history(tx, q, generationId, "listing", listingId, "generationId", null, generationId, "APPROVED", adminId, "RETAILER");
          // when approved by a human, apply the price that came with the discovery
          if (adminId && p.item) afterCommit.push(() => applyItemToListing(listingId, p.item as NormalizedItem));
          afterCommit.push(() => recomputeGenerationPricing(generationId));
        } else {
          await tx.retailerListing.update({ where: { id: listingId }, data: { status: "REMOVED", generationId: null } });
        }
        break;
      }
      case "SPEC_CHANGE": {
        const genId = q.entityId!;
        const changes = ((p.changes as SpecChange[]) ?? []).filter((c) => !overrides?.fields || (overrides.fields as string[]).includes(c.field));
        const origin = (p.origin as "OFFICIAL" | "RETAILER" | "MANUAL") ?? "OFFICIAL";
        if (approve) {
          const spec = await tx.shoeSpecification.findUnique({ where: { generationId: genId } });
          const patch = Object.fromEntries(changes.map((c) => [c.field, c.next]));
          if (spec) await tx.shoeSpecification.update({ where: { generationId: genId }, data: { ...(patch as object), version: { increment: 1 } } });
          else await tx.shoeSpecification.create({ data: { generationId: genId, ...(patch as object) } as Prisma.ShoeSpecificationUncheckedCreateInput });
          for (const c of changes) {
            await history(tx, q, genId, "specification", genId, c.field, c.previous, c.next, "APPROVED", adminId, origin);
            await tx.specificationSource.upsert({
              where: { generationId_field: { generationId: genId, field: c.field } },
              create: { generationId: genId, field: c.field, origin, dataSourceId: q.dataSourceId, sourceUrl: q.sourceUrl, verificationStatus: "VERIFIED" },
              update: { origin, dataSourceId: q.dataSourceId, sourceUrl: q.sourceUrl, verificationStatus: "VERIFIED", recordedAt: new Date() },
            });
          }
          await tx.shoeGeneration.updateMany({ where: { id: genId, verificationStatus: "CONFLICT" }, data: { verificationStatus: "VERIFIED" } });
        } else {
          for (const c of changes) await history(tx, q, genId, "specification", genId, c.field, c.previous, c.next, "REJECTED", adminId, origin);
          await tx.shoeGeneration.updateMany({ where: { id: genId, verificationStatus: "CONFLICT" }, data: { verificationStatus: "PENDING" } });
        }
        break;
      }
      case "DESCRIPTION": {
        const gen = await tx.shoeGeneration.findUniqueOrThrow({ where: { id: q.entityId! } });
        if (approve) await tx.shoeGeneration.update({ where: { id: gen.id }, data: { description: String(p.description) } });
        await history(tx, q, gen.id, "generation", gen.id, "description", gen.description, p.description, approve ? "APPROVED" : "REJECTED", adminId);
        break;
      }
      case "RELEASE_INFO":
      case "DISCONTINUED": {
        if (!q.entityId) break; // general announcement — reviewing it is the action
        const gen = await tx.shoeGeneration.findUniqueOrThrow({ where: { id: q.entityId } });
        const releaseDate = p.releaseDate ? new Date(String(p.releaseDate)) : gen.releaseDate;
        if (approve) await tx.shoeGeneration.update({ where: { id: gen.id }, data: { releaseStatus: p.releaseStatus as never, releaseDate, releaseYear: releaseDate?.getFullYear() ?? gen.releaseYear } });
        await history(tx, q, gen.id, "generation", gen.id, "releaseStatus", { status: gen.releaseStatus, date: gen.releaseDate }, { status: p.releaseStatus, date: p.releaseDate ?? null }, approve ? "APPROVED" : "REJECTED", adminId);
        break;
      }
      case "NEW_COLOURWAY": {
        if (approve) {
          const v = await tx.shoeVariant.upsert({ where: { generationId_colourway: { generationId: q.entityId!, colourway: String(p.colourway) } }, create: { generationId: q.entityId!, colourway: String(p.colourway), dataOrigin: "RETAILER" }, update: {} });
          await history(tx, q, q.entityId!, "variant", v.id, "colourway", null, p.colourway, "APPROVED", adminId, "RETAILER");
        }
        break;
      }
      case "PRICE":
      case "STOCK":
      case "AFFILIATE_LINK": {
        if (approve && p.item) afterCommit.push(() => applyItemToListing(q.entityId!, p.item as NormalizedItem, true));
        break;
      }
      case "EXPERT_REVIEW":
      case "BUYING_GUIDE": {
        if (q.entityId) await tx.article.update({ where: { id: q.entityId }, data: approve ? { status: "PUBLISHED", publishedAt: new Date() } : { status: "DRAFT" } });
        break;
      }
      case "PERFORMANCE_ASSESSMENT": {
        if (q.entityId) await tx.performanceAssessment.update({ where: { id: q.entityId }, data: { status: approve ? "APPROVED" : "REJECTED" } });
        break;
      }
    }
    await tx.verificationQueueItem.update({ where: { id: q.id }, data: { status: approve ? "APPROVED" : "REJECTED", reviewedById: adminId, reviewedAt: new Date(), reviewNote: note ?? null } });
    if (q.discoveryRecordId) await tx.discoveryRecord.update({ where: { id: q.discoveryRecordId }, data: { status: approve ? (adminId ? "APPROVED" : "AUTO_APPLIED") : "REJECTED" } });
    if (q.entityId && ["NEW_MODEL", "NEW_GENERATION"].includes(q.changeType)) await tx.$executeRaw`SELECT runspec_refresh_search_text(${q.entityId})`;
  });

  for (const fn of afterCommit) await fn();
  // Newly published shoes and approved spec changes: tell IndexNow so search engines re-crawl quickly.
  if (approve && q.entityId && ["NEW_GENERATION", "SPEC_CHANGE", "DESCRIPTION", "RELEASE_INFO"].includes(q.changeType)) notifyShoeChanged(q.entityId);
  if (adminId) await audit(adminId, `queue.${decision.toLowerCase()}`, "verification_queue", q.id, { changeType: q.changeType, entityId: q.entityId }, { note, overrides });
  afterCommit = [];
  return prisma.verificationQueueItem.findUniqueOrThrow({ where: { id } });
}

async function applyItemToListing(listingId: string, item: NormalizedItem, force = false) {
  const { applyListingUpdate } = await import("./pipeline");
  const listing = await prisma.retailerListing.findUniqueOrThrow({ where: { id: listingId }, include: { retailer: true, dataSource: { include: { retailer: true } } } });
  if (!listing.dataSource) return;
  await applyListingUpdate(
    { source: listing.dataSource, syncJobId: null, mode: "offers", stats: emptyStats(), log: async () => undefined },
    listing,
    listing.retailer,
    item,
    { force }
  );
}
