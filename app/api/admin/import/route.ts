import { z } from "zod";
import { ApiError, authorize, handler, ok } from "@/lib/api";
import { audit } from "@/lib/audit";
import { parseCsv, mapFeedRow } from "@/lib/connectors/feed";
import { runManualImport } from "@/lib/jobs/runner";
import type { NormalizedItem } from "@/lib/connectors/types";

/**
 * POST /api/admin/import (multipart: file, retailerId?, kind=product|announcement)
 * Manual editorial import — every row goes through the same validation pipeline and
 * approval rules as automated sources.
 */
export const POST = handler(async (req: Request) => {
  const u = await authorize("data.approve");
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError(422, "file_required", "Attach a CSV or JSON file");
  if (file.size > 5 * 1024 * 1024) throw new ApiError(413, "too_large", "Max 5 MB");
  const retailerId = (form.get("retailerId") as string) || null;
  const kind = z.enum(["product", "announcement"]).parse(form.get("kind") ?? "product");
  const text = await file.text();
  let rows: Record<string, unknown>[];
  if (file.name.endsWith(".json") || file.type.includes("json")) {
    try { const j = JSON.parse(text); rows = Array.isArray(j) ? j : j.products ?? j.items ?? []; } catch { throw new ApiError(422, "invalid_json", "File is not valid JSON"); }
  } else rows = parseCsv(text);
  if (!rows.length) throw new ApiError(422, "empty", "No rows found");
  if (rows.length > 2000) throw new ApiError(422, "too_many_rows", "Max 2,000 rows per import");
  const items = rows.map((r) => mapFeedRow(r, { defaultCurrency: "INR" })).filter((x): x is NormalizedItem => !!x).map((i) => ({ ...i, kind }));
  if (!items.length) throw new ApiError(422, "unmapped", "No rows had the required id and title columns");
  const result = await runManualImport(items, u.id, retailerId);
  await audit(u.id, "import.manual", "data_source", null, undefined, { file: file.name, rows: rows.length, ...result.stats });
  return ok({ rows: rows.length, mapped: items.length, ...result });
});
