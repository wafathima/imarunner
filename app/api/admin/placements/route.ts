import { ApiError, authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { placementSchema } from "@/lib/admin/placements";
export const POST = handler(async (req: Request) => {
  const u = await authorize("settings.manage");
  const b = await parseBody(req, placementSchema);
  const startsAt = new Date(b.startsAt), endsAt = new Date(b.endsAt);
  if (!(endsAt > startsAt)) throw new ApiError(422, "dates", "End must be after start");
  const p = await prisma.placement.create({ data: { ...b, startsAt, endsAt } });
  await audit(u.id, "placement.create", "placement", p.id, undefined, b);
  return ok(p, 201);
});
