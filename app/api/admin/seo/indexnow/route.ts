import { ApiError, authorize, handler, ok } from "@/lib/api";
import { audit } from "@/lib/audit";
import { indexNowReady, submitIndexNow } from "@/lib/indexnow";
import sitemap from "@/app/sitemap";

/** POST — submit every URL in the sitemap to IndexNow (use after launch or a big catalogue update). */
export const POST = handler(async () => {
  const u = await authorize("seo.manage");
  if (!indexNowReady()) throw new ApiError(422, "not_configured", "Set INDEXNOW_KEY and a public https APP_URL in .env first");
  const urls = (await sitemap()).map((e) => e.url);
  const r = await submitIndexNow(urls);
  await audit(u.id, "seo.indexnow_submit", "site", "sitemap", undefined, { urls: urls.length, status: r.status });
  if (!r.submitted) throw new ApiError(502, "indexnow_failed", `IndexNow did not accept the list${r.status ? ` (HTTP ${r.status})` : ""}. Check that /indexnow-key.txt shows your key.`);
  return ok(r);
});
