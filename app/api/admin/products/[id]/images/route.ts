import { z } from "zod";
import { authorize, handler, ok, parseBody } from "@/lib/api";
import { audit } from "@/lib/audit";
import { notifyShoeChanged } from "@/lib/indexnow";
import { addShoePhoto, removeShoePhoto, reorderShoePhotos, setPhotoAngle, MAX_SHOE_PHOTOS, PHOTO_ANGLES } from "@/lib/shoe-photos";

/** POST — attach a licensed photo (URL from /api/admin/uploads or an approved CDN). Up to four per shoe. */
export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("products.write");
  const { id } = await params;
  const b = await parseBody(req, z.object({ url: z.string().url().or(z.string().startsWith("/uploads/")), alt: z.string().max(200).optional().nullable(), credit: z.string().max(200).optional().nullable(), licence: z.string().min(2).max(200) }));
  const img = await addShoePhoto(id, b);
  await audit(u.id, "image.add", "shoe_image", img.id, undefined, b);
  notifyShoeChanged(id);
  return ok(img, 201);
});

/** PATCH { order: imageId[] } — new order (the first photo becomes the main one), or { imageId, angle } — tag a photo's angle. */
export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("products.write");
  const { id } = await params;
  const b = await parseBody(req, z.union([
    z.object({ order: z.array(z.string().min(1)).min(1).max(MAX_SHOE_PHOTOS) }),
    z.object({ imageId: z.string().min(1), angle: z.enum(PHOTO_ANGLES) }),
  ]));
  if ("order" in b) {
    await reorderShoePhotos(id, b.order);
    await audit(u.id, "image.reorder", "shoe_generation", id, undefined, { order: b.order });
    return ok({ order: b.order });
  }
  const img = await setPhotoAngle(id, b.imageId, b.angle);
  await audit(u.id, "image.angle", "shoe_image", b.imageId, undefined, { angle: b.angle });
  return ok(img);
});

/** DELETE ?imageId= */
export const DELETE = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("products.write");
  const { id } = await params;
  const imageId = new URL(req.url).searchParams.get("imageId") ?? "";
  const r = await removeShoePhoto(id, imageId);
  await audit(u.id, "image.delete", "shoe_image", imageId);
  notifyShoeChanged(id);
  return ok(r);
});
