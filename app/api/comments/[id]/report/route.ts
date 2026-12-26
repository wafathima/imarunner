import { authed, handler, limit, ok, parseBody } from "@/lib/api";
import { formatReport, reportComment, reportInputSchema } from "@/lib/community";

/** POST { reason: spam|offensive|fake|off_topic|personal_info|other, details? } (free-text reason still accepted). */
export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  await limit(req, "report", 20, 3600);
  const u = await authed();
  const { id } = await params;
  return ok(await reportComment(id, u.id, formatReport(await parseBody(req, reportInputSchema))));
});
