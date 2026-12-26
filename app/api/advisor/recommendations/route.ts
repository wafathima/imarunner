import { z } from "zod";
import { handler, limit, ok, parseBody } from "@/lib/api";
import { advisorAnswersSchema } from "@/lib/advisor";
import { runAdvisor } from "@/lib/advisor-service";
import { getCurrentUser } from "@/lib/auth/session";

const schema = z.object({ answers: advisorAnswersSchema, sessionKey: z.string().max(64).optional(), narrative: z.boolean().optional() });

/** POST /api/advisor/recommendations — weighted ranking over database products (top 5). */
export const POST = handler(async (req: Request) => {
  await limit(req, "advisor", 20, 60);
  const b = await parseBody(req, schema);
  const user = await getCurrentUser();
  const r = await runAdvisor(b.answers, { userId: user?.id, sessionKey: b.sessionKey, withNarrative: b.narrative !== false });
  return ok({
    id: r.id, engine: r.engine, candidatesConsidered: r.candidatesConsidered, narrative: r.narrative,
    results: r.results.map((x) => ({ ...x.candidate, score: x.score, breakdown: x.breakdown, reasons: x.reasons, limitations: x.limitations, suitableFor: x.suitableFor })),
    disclaimer: "Recommendations are based on product data and your answers. They are not medical advice and cannot guarantee injury prevention.",
  });
});
