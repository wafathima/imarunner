import { draftMode } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";

/** GET /api/admin/preview?path=/shoe/<slug> — lets admins see unpublished shoes and guides (Next.js draft mode). */
export async function GET(req: Request) {
  const u = await getCurrentUser();
  const path = new URL(req.url).searchParams.get("path") ?? "/";
  if (!u || !can(u.permissions, "admin.access")) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(path)}`, req.url));
  if (!/^\/(shoe|guides)\/[a-z0-9-]+$/.test(path)) return NextResponse.json({ error: "invalid_path" }, { status: 400 });
  (await draftMode()).enable();
  return NextResponse.redirect(new URL(path, req.url));
}
