import { indexNowKey } from "@/lib/indexnow";

/** Proves to IndexNow that this site owns the key (see lib/indexnow.ts). */
export function GET() {
  const k = indexNowKey();
  return k ? new Response(k, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" } }) : new Response("Not found", { status: 404 });
}
