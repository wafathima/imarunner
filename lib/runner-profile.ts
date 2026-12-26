import { z } from "zod";
import { ApiError } from "./api";
import { prisma } from "./db";
import { randomToken } from "./crypto";
import { LINK, mediaView, type MediaView } from "./community";

/**
 * Opt-in public runner profiles. Off by default. When on, the runner gets a random handle
 * (e.g. "runner-k3f9q2ma") — never their user id, email or real name — and /runners/[handle]
 * shows only what they chose to make public plus their approved reviews.
 */

/** Profile fields to select alongside a review's user when building public review data. */
export const AUTHOR_SELECT = { name: true, profile: { select: { displayName: true, publicProfile: true, publicHandle: true } } } as const;

type AuthorUser = { name: string | null; profile?: { displayName: string | null; publicProfile?: boolean; publicHandle?: string | null } | null };

/** Name + optional profile handle for a review author. The handle is only present when they opted in. */
export function publicAuthor(u: AuthorUser): { author: string; authorHandle: string | null } {
  const author = u.profile?.displayName || u.name?.split(" ")[0] || "Runner";
  const authorHandle = u.profile?.publicProfile && u.profile.publicHandle ? u.profile.publicHandle : null;
  return { author, authorHandle };
}

const noLinks = (label: string) => (v: string | null | undefined) => !v || !LINK.test(v) || `${label}: links aren't allowed`;

export const publicProfileSchema = z.object({
  enabled: z.boolean(),
  displayName: z.string().trim().min(2, "Display name needs at least 2 characters").max(40).nullable().optional(),
  publicBio: z.string().trim().max(160, "Keep your bio to 160 characters").nullable().optional(),
  city: z.string().trim().max(40).nullable().optional(),
});
export type PublicProfileInput = z.infer<typeof publicProfileSchema>;

const HANDLE = /^runner-[a-z0-9]{8}$/;
export const isHandle = (h: string) => HANDLE.test(h);

function newHandle() {
  return `runner-${randomToken(12).toLowerCase().replace(/[^a-z0-9]/g, "").padEnd(8, "x").slice(0, 8)}`;
}

/** Turn the public profile on/off and update its public fields. Returns the handle (kept when switched off, so re-enabling keeps the same URL). */
export async function updatePublicProfile(userId: string, input: PublicProfileInput) {
  for (const [label, v] of [["Display name", input.displayName], ["Bio", input.publicBio], ["City", input.city]] as const) {
    const ok = noLinks(label)(v);
    if (ok !== true) throw new ApiError(422, "links_not_allowed", ok);
  }
  const existing = await prisma.userProfile.findUnique({ where: { userId }, select: { publicHandle: true, displayName: true } });
  if (input.enabled && !(input.displayName ?? existing?.displayName)) throw new ApiError(422, "display_name_required", "Choose a public display name for your profile");
  let handle = existing?.publicHandle ?? null;
  if (input.enabled && !handle) {
    for (let i = 0; i < 5 && !handle; i++) {
      const h = newHandle();
      if (!(await prisma.userProfile.findUnique({ where: { publicHandle: h }, select: { id: true } }))) handle = h;
    }
    if (!handle) throw new ApiError(500, "handle_failed", "Couldn't create a profile link, please try again");
  }
  const data = {
    publicProfile: input.enabled,
    publicHandle: handle,
    ...(input.displayName !== undefined ? { displayName: input.displayName || null } : {}),
    ...(input.publicBio !== undefined ? { publicBio: input.publicBio || null } : {}),
    ...(input.city !== undefined ? { city: input.city || null } : {}),
  };
  await prisma.userProfile.upsert({ where: { userId }, create: { userId, ...data }, update: data });
  return { enabled: input.enabled, handle };
}

export type PublicRunnerReview = {
  id: string; overall: number; title: string; body: string; author: string; authorHandle: string | null; createdAt: string;
  verifiedPurchase: boolean; helpfulCount: number; commentCount: number; runningExperience: string | null; weeklyKm: number | null;
  dateOfUse: string | null; kmUsed: number | null; sizing: string | null; ratings: Record<string, number>; media: MediaView[];
  shoe: { slug: string; fullName: string };
};

export type PublicRunner = {
  handle: string; displayName: string; city: string | null; bio: string | null; memberSince: string;
  counts: { reviews: number; photos: number; helpful: number };
  reviews: PublicRunnerReview[];
};

/** The public view of an opted-in runner, or null (→ 404) when the handle is unknown or the profile is off. */
export async function getPublicRunner(handle: string): Promise<PublicRunner | null> {
  if (!isHandle(handle)) return null;
  const p = await prisma.userProfile.findUnique({
    where: { publicHandle: handle },
    select: { publicProfile: true, displayName: true, publicBio: true, city: true, user: { select: { id: true, name: true, createdAt: true, deletedAt: true } } },
  });
  if (!p || !p.publicProfile || p.user.deletedAt) return null;
  const reviews = await prisma.review.findMany({
    where: { userId: p.user.id, status: "APPROVED", deletedAt: null, generation: { publishStatus: "PUBLISHED", deletedAt: null } },
    include: { ratings: true, media: { orderBy: { position: "asc" } }, generation: { select: { slug: true, fullName: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const displayName = p.displayName || p.user.name?.split(" ")[0] || "Runner";
  const views: PublicRunnerReview[] = reviews.map((r) => ({
    id: r.id, overall: r.overall, title: r.title, body: r.body, author: displayName, authorHandle: handle, createdAt: r.createdAt.toISOString(),
    verifiedPurchase: r.verifiedPurchase, helpfulCount: r.helpfulCount, commentCount: r.commentCount, runningExperience: r.runningExperience, weeklyKm: r.weeklyKm,
    dateOfUse: r.dateOfUse?.toISOString().slice(0, 10) ?? null, kmUsed: r.kmUsed, sizing: r.sizing,
    ratings: Object.fromEntries(r.ratings.map((x) => [x.aspect, x.score])), media: r.media.map(mediaView),
    shoe: { slug: r.generation.slug, fullName: r.generation.fullName },
  }));
  return {
    handle, displayName, city: p.city, bio: p.publicBio, memberSince: p.user.createdAt.toISOString(),
    counts: { reviews: views.length, photos: views.reduce((n, r) => n + r.media.filter((m) => m.kind === "PHOTO").length, 0), helpful: views.reduce((n, r) => n + r.helpfulCount, 0) },
    reviews: views,
  };
}

/** Handles of opted-in runners with at least one approved review (for the sitemap). */
export async function publicRunnerHandles(): Promise<{ handle: string; updatedAt: Date }[]> {
  const rows = await prisma.userProfile.findMany({
    where: { publicProfile: true, publicHandle: { not: null }, user: { deletedAt: null, reviews: { some: { status: "APPROVED", deletedAt: null } } } },
    select: { publicHandle: true, updatedAt: true },
    take: 5000,
  });
  return rows.map((r) => ({ handle: r.publicHandle!, updatedAt: r.updatedAt }));
}
