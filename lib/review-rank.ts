/**
 * "Most helpful" ordering, shared by the shoe page list, /reviews and runner profiles.
 *
 * Rule: score = helpful likes + 2 if the review has at least one photo or video. Higher score first;
 * ties go to the newer review. The bonus means a review with photos outranks one with the same or
 * one fewer like, but a clearly more helpful text-only review still wins. Nothing else feeds this score:
 * sponsorship, affiliate commission and brand never affect review order.
 */
export const MEDIA_BONUS = 2;

export type Rankable = { helpfulCount: number; createdAt: string | Date; media?: unknown[] | null };

export function helpfulScore(r: Rankable, helpful = r.helpfulCount): number {
  return helpful + ((r.media?.length ?? 0) > 0 ? MEDIA_BONUS : 0);
}

export function byMostHelpful<T extends Rankable>(helpfulOf: (r: T) => number = (r) => r.helpfulCount) {
  const t = (d: string | Date) => (typeof d === "string" ? Date.parse(d) : d.getTime());
  return (a: T, b: T) => helpfulScore(b, helpfulOf(b)) - helpfulScore(a, helpfulOf(a)) || t(b.createdAt) - t(a.createdAt);
}
