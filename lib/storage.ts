import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomToken } from "./crypto";

const SIGNATURES: Array<{ mime: string; ext: string; test: (b: Buffer) => boolean }> = [
  { mime: "image/jpeg", ext: "jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/png", ext: "png", test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: "image/webp", ext: "webp", test: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP" },
  { mime: "image/avif", ext: "avif", test: (b) => b.subarray(4, 12).toString() === "ftypavif" },
];

/** Detect the real file type from magic bytes — never trust the client's filename or MIME type. SVG is refused (XSS risk). */
export function sniffImage(buf: Buffer) {
  return SIGNATURES.find((s) => s.test(buf)) ?? null;
}

/**
 * Store an upload. Uses Vercel Blob when BLOB_READ_WRITE_TOKEN is set, S3-compatible storage when S3_BUCKET is configured (see docs),
 * otherwise the local `public/uploads` directory (development / single-node only).
 */
export async function storeImage(buf: Buffer): Promise<{ url: string; mime: string; bytes: number }> {
  const t = sniffImage(buf);
  if (!t) throw new Error("Only JPEG, PNG, WebP or AVIF images are allowed");
  if (buf.length > 5 * 1024 * 1024) throw new Error("Max image size is 5 MB");
  return storeBuffer(buf, t.ext, t.mime);
}

/** Write already-validated bytes to the configured storage and return the public URL. */
export async function storeBuffer(buf: Buffer, ext: string, mime: string): Promise<{ url: string; mime: string; bytes: number }> {
  const name = `${new Date().toISOString().slice(0, 7)}/${randomToken(12)}.${ext}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    // Vercel Blob (serverless hosts have no persistent disk)
    const { put } = await import("@vercel/blob");
    const blob = await put(`uploads/${name}`, buf, { access: "public", contentType: mime, addRandomSuffix: false });
    return { url: blob.url, mime, bytes: buf.length };
  }
  if (process.env.S3_BUCKET) {
    throw new Error("S3 storage is configured but the S3 adapter is not installed in this build. See docs/DEPLOYMENT.md → Object storage.");
  }
  const dir = path.join(process.cwd(), "public", "uploads", path.dirname(name));
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(process.cwd(), "public", "uploads", name), buf, { mode: 0o644 });
  return { url: `/uploads/${name}`, mime, bytes: buf.length };
}

/** True for URLs our own storage produced (local /uploads/… or the Vercel Blob host). */
export function isOwnUploadUrl(url: string): boolean {
  if (/^\/uploads\/\d{4}-\d{2}\/[A-Za-z0-9_-]+\.(jpg|png|webp|avif)$/.test(url)) return true;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.hostname.endsWith(".public.blob.vercel-storage.com") && u.pathname.startsWith("/uploads/");
  } catch { return false; }
}
