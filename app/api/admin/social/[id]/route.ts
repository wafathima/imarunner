import { z } from "zod";
import { authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";

/** PATCH { hidden } — hide an Instagram post from the website (it stays on Instagram). */
export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("content.publish");
  const { id } = await params;
  const b = await parseBody(req, z.object({ hidden: z.boolean() }));
  const p = await prisma.socialPost.update({ where: { id }, data: { hidden: b.hidden } });
  await audit(u.id, b.hidden ? "social.hide" : "social.show", "social_post", id);
  return ok(p);
});
