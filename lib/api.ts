import { revalidatePath } from "next/cache";
import { invalidatePrefix } from "./redis";
import { NextResponse } from "next/server";
import { ZodError, type ZodSchema } from "zod";
import { getCurrentUser, type SessionUser } from "./auth/session";
import { can, type PermissionKey } from "./auth/permissions";
import { rateLimit } from "./rate-limit";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}

export const ok = (data: unknown, init?: number | ResponseInit) =>
  NextResponse.json({ ok: true, data }, typeof init === "number" ? { status: init } : init);

export function fail(e: unknown) {
  if (e instanceof ApiError) return NextResponse.json({ ok: false, error: { code: e.code, message: e.message, details: e.details } }, { status: e.status });
  if (e instanceof ZodError) return NextResponse.json({ ok: false, error: { code: "validation_error", message: "Invalid request", details: e.flatten() } }, { status: 422 });
  console.error("[api]", e);
  return NextResponse.json({ ok: false, error: { code: "internal_error", message: "Something went wrong" } }, { status: 500 });
}

export async function parseBody<T>(req: Request, schema: ZodSchema<T>): Promise<T> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new ApiError(400, "invalid_json", "Request body must be JSON");
  }
  return schema.parse(json);
}

export async function authed(): Promise<SessionUser> {
  const u = await getCurrentUser();
  if (!u) throw new ApiError(401, "unauthenticated", "Sign in required");
  return u;
}

export async function authorize(p: PermissionKey): Promise<SessionUser> {
  const u = await authed();
  if (!can(u.permissions, "admin.access") || !can(u.permissions, p)) throw new ApiError(403, "forbidden", `Missing permission: ${p}`);
  return u;
}

export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

export async function limit(req: Request, bucket: string, max: number, windowSec: number) {
  const r = await rateLimit(`${bucket}:${clientIp(req)}`, max, windowSec);
  if (!r.allowed) throw new ApiError(429, "rate_limited", `Too many requests. Retry in ${r.retryAfter}s`);
}

/** Wrap a route handler with uniform error handling. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      const res = await fn(...args);
      const req = args[0];
      // Admin changes (products, specs, prices, content…) refresh the cached public pages right away.
      if (req instanceof Request && req.method !== "GET" && res.ok && new URL(req.url).pathname.startsWith("/api/admin/")) {
        try { revalidatePath("/", "layout"); } catch { /* outside a Next.js request (tests, worker) */ }
        // …and drop the short-lived catalogue caches so lists and filters show the change straight away.
        await Promise.all(["list:", "facets:"].map((p) => invalidatePrefix(p))).catch(() => undefined);
      }
      return res;
    } catch (e) {
      return fail(e);
    }
  };
}
