import Anthropic from "@anthropic-ai/sdk";
import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { publicWhere } from "./catalog";
import { num } from "./format";
import { llmConfigured } from "./env";
import { recommend, type AdvisorAnswers, type AdvisorCandidate, type AdvisorResult } from "./advisor";

/** Load every published generation as a candidate. Sponsored status is deliberately ignored. */
export async function loadCandidates(): Promise<AdvisorCandidate[]> {
  const gens = await prisma.shoeGeneration.findMany({
    where: { ...publicWhere, releaseStatus: { in: ["RELEASED"] } },
    include: {
      model: { include: { brand: true } }, specification: true, images: { take: 1, orderBy: { position: "asc" } },
      listings: { where: { status: "ACTIVE", verified: true }, select: { sizesAvailable: true, inStock: true, imageUrl: true } },
    },
  });
  return gens.map((g) => ({
    id: g.id, slug: g.slug, fullName: g.fullName, brandSlug: g.model.brand.slug, brandName: g.model.brand.name, imageUrl: g.images[0]?.url ?? g.listings.find((l) => l.imageUrl)?.imageUrl ?? null,
    price: num(g.lowestPrice), sizesInStock: [...new Set(g.listings.filter((l) => l.inStock !== false).flatMap((l) => l.sizesAvailable))], retailerCount: g.listings.length,
    spec: g.specification ? {
      weightGrams: g.specification.weightGrams, dropMm: num(g.specification.dropMm), heelStackMm: num(g.specification.heelStackMm),
      cushioning: g.specification.cushioning, stability: g.specification.stability, widthOptions: g.specification.widthOptions,
      surfaces: g.specification.surfaces, usages: g.specification.usages, plateType: g.specification.plateType,
    } : null,
  }));
}

/**
 * Optional plain-language summary written by Claude. It receives ONLY the already-ranked
 * database products and their computed reasons, so it cannot introduce new shoe models.
 * Returns null when ANTHROPIC_API_KEY is not configured or the call fails.
 */
async function narrative(answers: AdvisorAnswers, results: AdvisorResult[], allNames: string[]): Promise<string | null> {
  if (!llmConfigured() || !results.length) return null;
  try {
    const client = new Anthropic();
    const facts = results.map((r, i) => ({ rank: i + 1, name: r.candidate.fullName, score: r.score, price: r.candidate.price, reasons: r.reasons, limitations: r.limitations }));
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 1200,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: "You summarise running shoe recommendations for runners in India. Use ONLY the shoes and facts provided; never mention any other shoe model, invent specifications or prices, give medical advice, or claim a shoe prevents injury. Write 3-5 short sentences in plain English, no lists, no headings.",
      messages: [{ role: "user", content: `Runner's answers: ${JSON.stringify(answers)}\n\nRanked results from our database: ${JSON.stringify(facts)}\n\nExplain briefly why the top picks fit and what trade-offs to consider.` }],
    });
    if (response.stop_reason === "refusal") return null;
    const text = response.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    // Guard: drop the narrative if it names a catalogue shoe that is not among the results.
    const allowed = new Set(results.map((r) => r.candidate.fullName));
    if (allNames.some((n) => !allowed.has(n) && text.includes(n))) return null;
    return text || null;
  } catch (e) {
    console.error("[advisor] narrative failed", (e as Error).message);
    return null;
  }
}

export async function runAdvisor(answers: AdvisorAnswers, ctx: { userId?: string | null; sessionKey?: string | null; withNarrative?: boolean }) {
  const candidates = await loadCandidates();
  const results = recommend(answers, candidates, 5);
  const text = ctx.withNarrative ? await narrative(answers, results, candidates.map((c) => c.fullName)) : null;
  const rec = await prisma.aiRecommendation.create({
    data: {
      userId: ctx.userId ?? null, sessionKey: ctx.sessionKey ?? null, answers: answers as unknown as Prisma.InputJsonValue,
      results: results.map((r) => ({ generationId: r.candidate.id, score: r.score, reasons: r.reasons, limitations: r.limitations })) as unknown as Prisma.InputJsonValue,
      narrative: text, engine: text ? "weighted-v1+llm-summary" : "weighted-v1",
    },
  });
  await prisma.analyticsEvent.create({ data: { type: "advisor", userId: ctx.userId ?? null, sessionKey: ctx.sessionKey ?? null, props: { results: results.length } } });
  return { id: rec.id, candidatesConsidered: candidates.length, results, narrative: text, engine: rec.engine };
}
