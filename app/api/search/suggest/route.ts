import { handler, limit, ok } from "@/lib/api";
import { suggestions } from "@/lib/catalog";

export const GET = handler(async (req: Request) => {
  await limit(req, "suggest", 120, 60);
  const q = new URL(req.url).searchParams.get("q")?.slice(0, 80) ?? "";
  if (q.trim().length < 2) return ok({ shoes: [], brands: [], categories: [], priceMax: null });
  return ok(await suggestions(q));
});
