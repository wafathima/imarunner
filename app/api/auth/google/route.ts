import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomToken } from "@/lib/crypto";
import { appUrl, googleAuthConfigured } from "@/lib/env";

/** Starts Google OAuth (authorization code flow with state). Requires GOOGLE_CLIENT_ID/SECRET. */
export async function GET(req: Request) {
  if (!googleAuthConfigured()) return NextResponse.json({ ok: false, error: { code: "not_configured", message: "Google sign-in is not configured" } }, { status: 501 });
  const state = randomToken(16);
  const next = new URL(req.url).searchParams.get("next") ?? "/profile";
  (await cookies()).set("rs_oauth", JSON.stringify({ state, next: next.startsWith("/") ? next : "/profile" }), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 600, path: "/" });
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.search = new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: `${appUrl()}/api/auth/google/callback`, response_type: "code", scope: "openid email profile", state, prompt: "select_account" }).toString();
  return NextResponse.redirect(u);
}
