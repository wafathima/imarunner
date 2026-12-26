import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/api";

export * from "./shoe-photo-slots";
import { MAX_SHOE_PHOTOS, angleAlt, photoAlt } from "./shoe-photo-slots";

/**
 * Validates a requested order: it must name every current photo exactly once.
 * Returns the ids in their new order, or throws.
 */
export function validateOrder(current: string[], order: string[]): string[] {
  const set = new Set(order);
  if (set.size !== order.length) throw new ApiError(422, "duplicate_ids", "Each photo can appear only once");
  if (order.length !== current.length || current.some((id) => !set.has(id))) throw new ApiError(422, "order_mismatch", "The order must include every photo of this shoe exactly once");
  return order;
}

export async function addShoePhoto(generationId: string, data: { url: string; alt?: string | null; credit?: string | null; licence: string }) {
  const g = await prisma.shoeGeneration.findUnique({ where: { id: generationId }, select: { fullName: true } });
  if (!g) throw new ApiError(404, "not_found", "Shoe not found");
  return prisma.$transaction(async (tx) => {
    const n = await tx.shoeImage.count({ where: { generationId } });
    if (n >= MAX_SHOE_PHOTOS) throw new ApiError(409, "photo_limit", `This shoe already has ${MAX_SHOE_PHOTOS} photos. Remove one first.`);
    return tx.shoeImage.create({ data: { generationId, url: data.url, alt: data.alt?.trim() || photoAlt(g.fullName, n), credit: data.credit ?? null, licence: data.licence, position: n } });
  });
}

export async function reorderShoePhotos(generationId: string, order: string[]) {
  const current = (await prisma.shoeImage.findMany({ where: { generationId }, orderBy: { position: "asc" }, select: { id: true } })).map((i) => i.id);
  validateOrder(current, order);
  await prisma.$transaction(order.map((id, position) => prisma.shoeImage.update({ where: { id }, data: { position } })));
  return order;
}

/** Deletes a photo and closes the gap so positions stay 0..n-1 (the next photo becomes main if the main one is removed). */
export async function removeShoePhoto(generationId: string, imageId: string) {
  const res = await prisma.shoeImage.deleteMany({ where: { id: imageId, generationId } });
  if (!res.count) throw new ApiError(404, "not_found", "Photo not found");
  const rest = await prisma.shoeImage.findMany({ where: { generationId }, orderBy: { position: "asc" }, select: { id: true, position: true } });
  await prisma.$transaction(rest.filter((r, i) => r.position !== i).map((r) => prisma.shoeImage.update({ where: { id: r.id }, data: { position: rest.indexOf(r) } })));
  return { deleted: true, remaining: rest.length };
}

/** Tags a photo with an angle (rewrites its alt text, which screen readers and search engines use). */
export async function setPhotoAngle(generationId: string, imageId: string, angle: string) {
  const img = await prisma.shoeImage.findFirst({ where: { id: imageId, generationId }, select: { id: true, generation: { select: { fullName: true } } } });
  if (!img) throw new ApiError(404, "not_found", "Photo not found");
  return prisma.shoeImage.update({ where: { id: imageId }, data: { alt: angleAlt(img.generation.fullName, angle) } });
}
