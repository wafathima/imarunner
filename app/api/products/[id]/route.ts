import { ApiError, handler, ok } from "@/lib/api";
import { findPublicGeneration, serializeGeneration } from "@/lib/public-product";
/** GET /api/products/:id (id or slug) */
export const GET = handler(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const g = await findPublicGeneration((await params).id);
  if (!g) throw new ApiError(404, "not_found", "Product not found");
  return ok(serializeGeneration(g));
});
