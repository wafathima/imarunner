import { readFile, stat } from "fs/promises";
import path from "path";

/**
 * Serves locally stored uploads (review photos, admin images). `next start` only serves files that were in
 * /public at build time, so anything uploaded afterwards needs this route. Not used with Vercel Blob storage,
 * whose URLs point at the blob host directly.
 */
const ROOT = path.join(process.cwd(), "public", "uploads");
const TYPES: Record<string, string> = { ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".avif": "image/avif" };

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path;
  if (!parts.every((p) => /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(p))) return new Response("Not found", { status: 404 });
  const file = path.resolve(ROOT, ...parts);
  const type = TYPES[path.extname(file).toLowerCase()];
  if (!type || !file.startsWith(ROOT + path.sep)) return new Response("Not found", { status: 404 });
  try {
    const s = await stat(file);
    if (!s.isFile()) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(await readFile(file)), {
      headers: { "Content-Type": type, "Content-Length": String(s.size), "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
