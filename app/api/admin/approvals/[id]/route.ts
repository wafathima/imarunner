import { z } from "zod";
import { ApiError, authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { applyQueueItem } from "@/lib/ingestion/approvals";

const schema = z.object({ decision: z.enum(["APPROVE", "REJECT"]), note: z.string().max(500).optional(), overrides: z.record(z.unknown()).optional() });

/** POST /api/admin/approvals/:id — approve or reject a verification-queue item. Editorial items need content.publish. */
export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const item = await prisma.verificationQueueItem.findUnique({ where: { id } });
  if (!item) throw new ApiError(404, "not_found", "Queue item not found");
  const u = await authorize(item.mode === "EDITORIAL" ? "content.publish" : "data.approve");
  const b = await parseBody(req, schema);
  try {
    return ok(await applyQueueItem(id, u.id, b.decision, b.note, b.overrides));
  } catch (e) {
    throw new ApiError(409, "cannot_apply", (e as Error).message);
  }
});
