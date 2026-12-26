import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { SPEC_FIELDS } from "../validation/specs";

export const generationSchema = z.object({
  modelId: z.string().optional().nullable(),
  brandId: z.string().optional().nullable(),
  newModelName: z.string().trim().max(80).optional().nullable(),
  generationLabel: z.string().trim().max(20).optional().nullable(),
  releaseYear: z.number().int().min(1990).max(2100).nullable().optional(),
  releaseDate: z.string().date().nullable().optional(),
  releaseStatus: z.enum(["RUMOURED", "ANNOUNCED", "UPCOMING", "RELEASED", "DISCONTINUED"]).optional(),
  gender: z.enum(["MEN", "WOMEN", "UNISEX"]).optional(),
  description: z.string().max(5000).nullable().optional(),
  officialUrl: z.string().url().nullable().optional(),
  previousGenerationId: z.string().nullable().optional(),
  publishStatus: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  verificationStatus: z.enum(["VERIFIED", "PENDING", "UNVERIFIED", "CONFLICT"]).optional(),
  isSponsored: z.boolean().optional(),
  categoryIds: z.array(z.string()).optional(),
  fitSizing: z.enum(["RUNS_SMALL", "TRUE_TO_SIZE", "RUNS_LARGE"]).nullable().optional(),
  fitToeBox: z.enum(["NARROW", "STANDARD", "ROOMY"]).nullable().optional(),
  fitNotes: z.string().max(600).nullable().optional(),
});

const nullableNum = z.number().nullable().optional();
export const specSchema = z.object({
  weightGrams: z.number().int().min(80).max(600).nullable().optional(),
  weightReference: z.string().max(40).nullable().optional(),
  heelStackMm: nullableNum, forefootStackMm: nullableNum, dropMm: z.number().min(-2).max(20).nullable().optional(),
  midsoleMaterial: z.string().max(120).nullable().optional(), midsoleTechnology: z.string().max(200).nullable().optional(),
  outsoleMaterial: z.string().max(120).nullable().optional(), upperMaterial: z.string().max(120).nullable().optional(),
  cushioning: z.enum(["MINIMAL", "MODERATE", "BALANCED", "HIGH", "MAX"]).nullable().optional(),
  stability: z.enum(["NEUTRAL", "STABLE_NEUTRAL", "STABILITY", "MOTION_CONTROL"]).nullable().optional(),
  pronationGuidance: z.string().max(200).nullable().optional(),
  widthOptions: z.array(z.enum(["NARROW", "STANDARD", "WIDE", "EXTRA_WIDE"])).optional(),
  waterproof: z.boolean().nullable().optional(), rockPlate: z.boolean().nullable().optional(), removableInsole: z.boolean().nullable().optional(),
  plateType: z.enum(["NONE", "CARBON", "NYLON", "TPU", "PEBAX", "FIBERGLASS", "OTHER"]).nullable().optional(),
  flexibility: z.string().max(60).nullable().optional(),
  surfaces: z.array(z.enum(["ROAD", "TRAIL", "TRACK", "TREADMILL", "MIXED"])).optional(),
  usages: z.array(z.enum(["DAILY", "LONG_RUN", "TEMPO", "RACE", "RECOVERY", "TRAIL", "INTERVALS", "BEGINNER"])).optional(),
  availableSizes: z.array(z.string().max(10)).optional(),
  origin: z.enum(["OFFICIAL", "LAB", "EDITORIAL", "RETAILER", "MANUAL"]),
  sourceUrl: z.string().url().nullable().optional(),
  verified: z.boolean().optional(),
});

/** Admin spec edit — writes a versioned history row for every changed field. Old values are kept in history. */
export async function updateSpecification(generationId: string, input: z.infer<typeof specSchema>, adminId: string) {
  const { origin, sourceUrl, verified, ...fields } = input;
  return prisma.$transaction(async (tx) => {
    const current = await tx.shoeSpecification.findUnique({ where: { generationId } });
    const changed: string[] = [];
    for (const f of SPEC_FIELDS) {
      if (!(f in fields)) continue;
      const next = (fields as Record<string, unknown>)[f];
      const prev = current ? (current as unknown as Record<string, unknown>)[f] : null;
      const norm = (v: unknown) => JSON.stringify(Array.isArray(v) ? [...v].sort() : v === undefined || v === "" ? null : typeof v === "object" && v !== null && "toNumber" in v ? Number(String(v)) : v);
      if (norm(prev) === norm(next)) continue;
      changed.push(f);
      await tx.specificationHistory.create({ data: { generationId, entityType: "specification", entityId: generationId, field: f, previousValue: (prev === undefined ? null : JSON.parse(JSON.stringify(prev))) as Prisma.InputJsonValue, newValue: (next === undefined ? null : next) as Prisma.InputJsonValue, origin, sourceUrl: sourceUrl ?? null, approvalStatus: "APPROVED", approvedById: adminId } });
      await tx.specificationSource.upsert({ where: { generationId_field: { generationId, field: f } }, create: { generationId, field: f, origin, sourceUrl: sourceUrl ?? null, verificationStatus: verified ? "VERIFIED" : "PENDING" }, update: { origin, sourceUrl: sourceUrl ?? null, verificationStatus: verified ? "VERIFIED" : "PENDING", recordedAt: new Date(), note: null } });
    }
    if (!changed.length) return { changed };
    const data = Object.fromEntries(changed.map((f) => [f, (fields as Record<string, unknown>)[f]]));
    if (current) await tx.shoeSpecification.update({ where: { generationId }, data: { ...data, version: { increment: 1 } } });
    else await tx.shoeSpecification.create({ data: { generationId, ...data } as Prisma.ShoeSpecificationUncheckedCreateInput });
    return { changed };
  });
}
