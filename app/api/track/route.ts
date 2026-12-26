import { z } from "zod";
import { clientIp, handler, parseBody } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

const schema = z.object({
  type: z.enum(["page_view", "search", "compare", "shoe_view", "advisor", "filter"]),
  path: z.string().max(300).optional(),
  sessionKey: z.string().max(64).optional(),
  entityId: z.string().max(40).optional(),
  props: z.record(z.unknown()).optional(),
});

export const POST = handler(async (req: Request) => {
  // Over the limit: drop the event quietly (204) so visitors' browsers never log an error for analytics.
  if (!(await rateLimit(`track:${clientIp(req)}`, 240, 60)).allowed) return new Response(null, { status: 204 });
  const b = await parseBody(req, schema);
  const user = await getCurrentUser();
  await prisma.analyticsEvent.create({ data: { type: b.type, path: b.path, sessionKey: b.sessionKey, entityId: b.entityId, userId: user?.id, props: (b.props ?? undefined) as object | undefined } });
  return new Response(null, { status: 204 });
});
