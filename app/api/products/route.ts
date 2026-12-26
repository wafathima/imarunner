import { handler, limit, ok } from "@/lib/api";
import { filtersFromParams, listShoes } from "@/lib/catalog";

/** GET /api/products — paginated catalogue (same filters as /api/search). */
export const GET = handler(async (req: Request) => {
  await limit(req, "products", 120, 60);
  const f = filtersFromParams(Object.fromEntries(new URL(req.url).searchParams.entries()));
  return ok(await listShoes(f));
});
