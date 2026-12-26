import { ApiError, authed, handler, limit, ok } from "@/lib/api";
import { MAX_PHOTO_BYTES, processReviewPhoto } from "@/lib/community";

/** POST multipart { file } — a runner's photo for their review. Re-encoded to WebP; EXIF/GPS removed. */
export const POST = handler(async (req: Request) => {
  await limit(req, "review-photo", 30, 3600);
  const u = await authed();
  if (!u.emailVerified) throw new ApiError(403, "email_unverified", "Please verify your email before adding photos");
  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_PHOTO_BYTES + 64 * 1024) throw new ApiError(413, "too_large", "Photos must be 5 MB or smaller");
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) throw new ApiError(422, "file_required", "Attach a photo");
  return ok(await processReviewPhoto(Buffer.from(await file.arrayBuffer())), 201);
});
