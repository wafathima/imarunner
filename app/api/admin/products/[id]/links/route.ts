import { authorize, handler, ok, parseBody } from "@/lib/api";
import { attachRetailerLink, linkSchema } from "@/lib/admin/attach-link";

/** POST /api/admin/products/:id/links — attach an affiliate product link + official retailer image. */
export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("retailers.write");
  const b = await parseBody(req, linkSchema);
  return ok(await attachRetailerLink((await params).id, b, u.id), 201);
});
