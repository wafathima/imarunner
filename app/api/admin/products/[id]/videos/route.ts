import { z } from "zod";
import { ApiError, authorize, handler, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { youtubeId } from "@/lib/youtube";

const schema = z.object({ url: z.string().url(), title: z.string().trim().min(3).max(160), creator: z.string().max(80).nullable().optional(), kind: z.enum(["review", "inhand", "brand"]).default("review") });

/** POST — attach a YouTube review / in-hand / brand video. DELETE ?videoId= */
export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("content.write");
  const { id } = await params;
  const b = await parseBody(req, schema);
  const vid = youtubeId(b.url);
  if (!vid) throw new ApiError(422, "invalid_video", "Paste a YouTube video URL (youtube.com/watch?v=…, youtu.be/…, or /shorts/…)");
  const n = await prisma.shoeVideo.count({ where: { generationId: id } });
  const v = await prisma.shoeVideo.upsert({ where: { generationId_provider_videoId: { generationId: id, provider: "youtube", videoId: vid } }, create: { generationId: id, videoId: vid, title: b.title, creator: b.creator ?? null, kind: b.kind, position: n }, update: { title: b.title, creator: b.creator ?? null, kind: b.kind } });
  await audit(u.id, "video.add", "shoe_video", v.id, undefined, b);
  return ok(v, 201);
});
export const DELETE = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("content.write");
  const videoId = new URL(req.url).searchParams.get("videoId") ?? "";
  await prisma.shoeVideo.deleteMany({ where: { id: videoId, generationId: (await params).id } });
  await audit(u.id, "video.delete", "shoe_video", videoId);
  return ok({ deleted: true });
});
