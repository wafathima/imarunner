/** Pure, client-safe photo constants and helpers (no database imports). */
/** Each shoe gets up to four photos, one per angle. Position 0 is the main photo used on cards and in search results. */
export const MAX_SHOE_PHOTOS = 4;
export const PHOTO_SLOTS = ["Side view", "Other side", "Top view", "Outsole"] as const;

/** Where a photo came from. Every photo must have one, so the site can always show a credit and prove permission. */
export const PHOTO_SOURCES = {
  own: { label: "Our own photo", credit: "Photo: I’m a Runner", licence: "Owned — I’m a Runner photo" },
  brand: { label: "Brand press kit", credit: "Image: brand press kit", licence: "Brand press kit — editorial use permitted" },
  retailer: { label: "Retailer affiliate feed", credit: "Image: retailer", licence: "Retailer affiliate programme image" },
  other: { label: "Other licence", credit: null, licence: null },
} as const;
export type PhotoSource = keyof typeof PHOTO_SOURCES;

/** Angles a photo can be tagged with. The angle belongs to the photo (it moves with it), unlike its position. */
export const PHOTO_ANGLES = ["Side view", "Other side", "Top view", "Outsole", "Heel", "Detail", "On foot"] as const;
export type PhotoAngle = (typeof PHOTO_ANGLES)[number];

/** Suggested angle for a new photo, by the slot it lands in. */
export const slotLabel = (position: number) => PHOTO_SLOTS[position] ?? `Photo ${position + 1}`;
export const angleAlt = (name: string, angle: string) => `${name} — ${angle.toLowerCase()}`;
export const photoAlt = (name: string, position: number) => angleAlt(name, slotLabel(position));
/** Reads the angle back from alt text written by angleAlt (null for custom alt text). */
export function angleOf(alt: string): PhotoAngle | null {
  const tail = alt.split(" — ").pop()?.trim().toLowerCase();
  return PHOTO_ANGLES.find((a) => a.toLowerCase() === tail) ?? null;
}

/** Moves one photo to a new index; used by “make main” and the arrow buttons. */
export function moveTo(ids: string[], id: string, index: number): string[] {
  const from = ids.indexOf(id);
  if (from < 0) return ids;
  const next = ids.filter((x) => x !== id);
  next.splice(Math.max(0, Math.min(index, next.length)), 0, id);
  return next;
}

