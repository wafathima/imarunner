import { ApiError, authorize, handler, limit, ok } from "@/lib/api";
import { audit } from "@/lib/audit";
import { storeImage } from "@/lib/storage";
/** POST multipart { file } — secure image upload (magic-byte check, size limit, random name). */
export const POST = handler(async (req: Request) => {
  const u = await authorize("content.write");
  await limit(req, "upload", 30, 600);
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) throw new ApiError(422, "file_required", "Attach an image");
  try {
    const r = await storeImage(Buffer.from(await file.arrayBuffer()));
    await audit(u.id, "upload.image", "upload", r.url, undefined, { bytes: r.bytes, mime: r.mime });
    return ok(r, 201);
  } catch (e) { throw new ApiError(422, "invalid_upload", (e as Error).message); }
});
