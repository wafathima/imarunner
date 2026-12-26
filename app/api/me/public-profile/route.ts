import { authed, handler, limit, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { publicProfileSchema, updatePublicProfile } from "@/lib/runner-profile";
import { revalidatePath } from "next/cache";

/** GET /api/me/public-profile — the signed-in runner's public profile settings. */
export const GET = handler(async () => {
  const u = await authed();
  const p = await prisma.userProfile.findUnique({ where: { userId: u.id }, select: { publicProfile: true, publicHandle: true, displayName: true, publicBio: true, city: true } });
  return ok({ enabled: !!p?.publicProfile, handle: p?.publicHandle ?? null, displayName: p?.displayName ?? null, publicBio: p?.publicBio ?? null, city: p?.city ?? null });
});

/** PATCH /api/me/public-profile — opt in/out of a public runner profile and edit its public fields. */
export const PATCH = handler(async (req: Request) => {
  await limit(req, "public-profile", 20, 3600);
  const u = await authed();
  const input = await parseBody(req, publicProfileSchema);
  const r = await updatePublicProfile(u.id, input);
  if (r.handle) revalidatePath(`/runners/${r.handle}`);
  return ok(r);
});
