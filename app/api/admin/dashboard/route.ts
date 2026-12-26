import { authorize, handler, ok } from "@/lib/api";
import { dashboardMetrics, dataHealth } from "@/lib/admin/metrics";
/** GET /api/admin/dashboard — live data-intelligence metrics (permission: data.view) */
export const GET = handler(async () => { await authorize("data.view"); const [m, h] = await Promise.all([dashboardMetrics(), dataHealth()]); return ok({ ...m, health: h }); });
